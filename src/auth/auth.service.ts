import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { User, SubscriptionPlan } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { SignupDto } from './dto/signup.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { InvitationsService } from '../invitations/invitations.service';
import { AcceptInvitationDto } from './dto/req.dto';
import { JwtPayload } from './types';
import { resolveRoleForLocation } from './utils/resolve-role';

type SafeUser = Omit<User, 'passwordHash' | 'pinHash'>;

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private prisma: PrismaService,
    private jwtService: JwtService,
    private invitationsService: InvitationsService,
  ) {}

  async signup(dto: SignupDto) {
    const existingUser = await this.usersService.findByEmail(dto.email);
    if (existingUser) {
      throw new ConflictException('Email already in use');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const slug = dto.organizationName.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const safeUser = await this.prisma.$transaction(async (tx) => {
      let org = await tx.organization.findUnique({ where: { slug } });
      if (org) {
        throw new ConflictException(
          'Organization name too similar to an existing one',
        );
      }

      org = await tx.organization.create({
        data: {
          name: dto.organizationName,
          slug,
          subscriptionPlan: SubscriptionPlan.FREE,
        },
      });

      await tx.location.create({
        data: {
          organizationId: org.id,
          name: dto.locationName || 'Main Store',
        },
      });

      const user = await tx.user.create({
        data: {
          organizationId: org.id,
          email: dto.email,
          passwordHash,
          firstName: dto.firstName,
          lastName: dto.lastName,
        },
      });

      const ownerRole = await tx.role.findUniqueOrThrow({ where: { name: 'OWNER' } });
      await tx.userLocationRole.create({
        data: { userId: user.id, locationId: null, roleId: ownerRole.id, assignedBy: user.id },
      });

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { passwordHash: _, pinHash, ...safe } = user;
      return safe;
    });

    return this.buildTokens(safeUser.id, safeUser.email, safeUser.organizationId, null);
  }

  async validateUser(email: string, pass: string): Promise<SafeUser | null> {
    const user = await this.usersService.findByEmail(email);
    if (user && (await bcrypt.compare(pass, user.passwordHash))) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { passwordHash, pinHash, ...result } = user;
      return result;
    }
    return null;
  }

  async login(user: SafeUser) {
    return this.buildTokens(user.id, user.email, user.organizationId, null);
  }

  async refreshTokens(refreshToken: string) {
    try {
      const decoded = this.jwtService.verify<JwtPayload>(refreshToken);

      const user = await this.usersService.findById(decoded.sub);
      if (!user) throw new UnauthorizedException('User not found');

      return this.buildTokens(user.id, user.email, user.organizationId, decoded.locationId);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) return;

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = await bcrypt.hash(rawToken, 10);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await this.prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt },
    });

    console.log(`[DEV ONLY] Password reset token for ${user.email}: ${rawToken}`);
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) throw new UnauthorizedException('Invalid email or password reset token');

    const userActiveTokens = await this.prisma.passwordResetToken.findMany({
      where: { userId: user.id, isUsed: false, expiresAt: { gt: new Date() } },
    });

    let matchedTokenRecord: any | null = null;
    for (const record of userActiveTokens) {
      if (await bcrypt.compare(dto.token, record.tokenHash)) {
        matchedTokenRecord = record;
        break;
      }
    }

    if (!matchedTokenRecord) {
      throw new UnauthorizedException('Invalid or expired password reset token');
    }

    await this.prisma.passwordResetToken.update({
      where: { id: matchedTokenRecord.id },
      data: { isUsed: true },
    });

    const newPasswordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: matchedTokenRecord.userId },
      data: { passwordHash: newPasswordHash },
    });
  }

  async acceptInvitation(dto: AcceptInvitationDto) {
    const user = await this.invitationsService.accept(dto);
    return this.buildTokens(user.id, user.email, user.organizationId, null);
  }

  async getMyLocations(userId: string, organizationId: string, role: string | null) {
    const isAdmin = role === 'SUPER_ADMIN' || role === 'OWNER';
    if (isAdmin) {
      return this.prisma.location.findMany({
        where: { organizationId, isActive: true },
        orderBy: { name: 'asc' },
      });
    }
    const assignments = await this.prisma.userLocationRole.findMany({
      where: { userId, locationId: { not: null } },
      include: { location: true },
    });
    return assignments.map((a) => a.location!).filter((l) => l.isActive);
  }

  async switchLocation(userId: string, organizationId: string, locationId: string) {
    const location = await this.prisma.location.findFirst({
      where: { id: locationId, organizationId, isActive: true },
    });
    if (!location) throw new UnauthorizedException('Location not found or not accessible');

    // Resolve role at this location (specific or org-wide fallback)
    const role = await resolveRoleForLocation(this.prisma, userId, locationId);
    if (!role) throw new UnauthorizedException('You are not assigned to this location');

    const user = await this.usersService.findById(userId);
    if (!user) throw new UnauthorizedException('User not found');

    const payload: JwtPayload = {
      sub: userId,
      email: user.email,
      role,
      organizationId,
      locationId,
    };

    return {
      accessToken: this.jwtService.sign(payload, { expiresIn: '15m' }),
      refreshToken: this.jwtService.sign(payload, { expiresIn: '30d' }),
      locationId,
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.usersService.findById(userId);
    if (!user) throw new UnauthorizedException('User not found');

    const isValid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!isValid) throw new UnauthorizedException('Invalid current password');

    const newPasswordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash },
    });
  }

  private async buildTokens(
    userId: string,
    email: string,
    organizationId: string | null,
    locationId: string | null,
  ) {
    const role = await resolveRoleForLocation(this.prisma, userId, locationId);

    const payload: JwtPayload = { sub: userId, email, role, organizationId, locationId };

    return {
      accessToken: this.jwtService.sign(payload, { expiresIn: '15m' }),
      refreshToken: this.jwtService.sign(payload, { expiresIn: '30d' }),
      user: payload,
    };
  }
}
