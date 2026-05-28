import { UserRole } from '@prisma/client';
import {
  SignupDto,
  LoginDto,
  RefreshTokenDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  AcceptInvitationDto,
  ChangePasswordDto,
} from './dto/req.dto';

export type SignupArg = SignupDto;

export type LoginArg = LoginDto;

export type RefreshTokenArg = RefreshTokenDto;

export type ForgotPasswordArg = ForgotPasswordDto;

export type ResetPasswordArg = ResetPasswordDto;

export type AcceptInvitationArg = AcceptInvitationDto;

export type ChangePasswordArg = ChangePasswordDto;

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  organizationId: string | null;
  locationId: string | null;
}

export type SwitchLocationArg = { locationId: string };

export type GetMyLocationsArg = Record<never, never>;
