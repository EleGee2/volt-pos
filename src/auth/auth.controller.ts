import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  Get,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiBody,
  ApiOkResponse,
  ApiCreatedResponse,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { BodySchema } from '@common/joi';
import { SuccessResponseObject } from '@common/utils';
import {
  signupSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  acceptInvitationSchema,
  changePasswordSchema,
  switchLocationSchema,
} from './schema/req.schema';
import {
  SignupDto,
  LoginDto,
  RefreshTokenDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  AcceptInvitationDto,
  ChangePasswordDto,
  SwitchLocationDto,
} from './dto/req.dto';
import {
  AuthTokenResDto,
  MessageResDto,
  ProfileResDto,
  SwitchLocationResDto,
  LocationListResDto,
} from './dto/res.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('signup')
  @BodySchema(signupSchema)
  @ApiOperation({ summary: 'Register a new organization and owner account' })
  @ApiBody({ type: SignupDto })
  @ApiCreatedResponse({ type: AuthTokenResDto })
  async signup(@Body() dto: SignupDto): Promise<AuthTokenResDto> {
    const data = await this.authService.signup(dto);
    return new SuccessResponseObject('Signup successful', data);
  }

  @Post('login')
  @UseGuards(LocalAuthGuard)
  @BodySchema(loginSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Log in and receive JWT tokens' })
  @ApiBody({ type: LoginDto })
  @ApiOkResponse({ type: AuthTokenResDto })
  async login(@Request() req: Request & { user: any }): Promise<AuthTokenResDto> {
    const data = await this.authService.login(req.user);
    return new SuccessResponseObject('Login successful', data);
  }

  @Post('refresh')
  @BodySchema(refreshTokenSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh JWT access token' })
  @ApiBody({ type: RefreshTokenDto })
  @ApiOkResponse({ type: AuthTokenResDto })
  async refresh(@Body() dto: RefreshTokenDto): Promise<AuthTokenResDto> {
    const data = await this.authService.refreshTokens(dto.refreshToken);
    return new SuccessResponseObject('Token refreshed', data);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiOkResponse({ type: ProfileResDto })
  getProfile(@Request() req: Request & { user: any }): ProfileResDto {
    return new SuccessResponseObject('Profile retrieved', req.user);
  }

  @Post('forgot-password')
  @BodySchema(forgotPasswordSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request a password reset email' })
  @ApiBody({ type: ForgotPasswordDto })
  @ApiOkResponse({ type: MessageResDto })
  async forgotPassword(@Body() dto: ForgotPasswordDto): Promise<MessageResDto> {
    await this.authService.forgotPassword(dto);
    return new SuccessResponseObject('Password reset email sent if account exists', null);
  }

  @Post('reset-password')
  @BodySchema(resetPasswordSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password using token from email' })
  @ApiBody({ type: ResetPasswordDto })
  @ApiOkResponse({ type: MessageResDto })
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<MessageResDto> {
    await this.authService.resetPassword(dto);
    return new SuccessResponseObject('Password reset successfully', null);
  }

  @Post('accept-invitation')
  @BodySchema(acceptInvitationSchema)
  @ApiOperation({ summary: 'Accept an invitation and create account' })
  @ApiBody({ type: AcceptInvitationDto })
  @ApiCreatedResponse({ type: AuthTokenResDto })
  async acceptInvitation(@Body() dto: AcceptInvitationDto): Promise<AuthTokenResDto> {
    const data = await this.authService.acceptInvitation(dto);
    return new SuccessResponseObject('Invitation accepted', data);
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  @BodySchema(changePasswordSchema)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change password for the authenticated user' })
  @ApiBody({ type: ChangePasswordDto })
  @ApiOkResponse({ type: MessageResDto })
  async changePassword(
    @Request() req: Request & { user: any },
    @Body() dto: ChangePasswordDto,
  ): Promise<MessageResDto> {
    await this.authService.changePassword(req.user.id, dto);
    return new SuccessResponseObject('Password changed successfully', null);
  }

  @Get('locations')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List locations the current user can switch to' })
  @ApiOkResponse({ type: LocationListResDto })
  async getMyLocations(@Request() req: Request & { user: any }): Promise<LocationListResDto> {
    const data = await this.authService.getMyLocations(
      req.user.id,
      req.user.organizationId,
      req.user.role,
    );
    return new SuccessResponseObject('Locations retrieved successfully', data);
  }

  @Post('switch-location')
  @UseGuards(JwtAuthGuard)
  @BodySchema(switchLocationSchema)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Switch active location and receive a location-scoped JWT' })
  @ApiBody({ type: SwitchLocationDto })
  @ApiOkResponse({ type: SwitchLocationResDto })
  async switchLocation(
    @Request() req: Request & { user: any },
    @Body() dto: SwitchLocationDto,
  ): Promise<SwitchLocationResDto> {
    const data = await this.authService.switchLocation(
      req.user.id,
      req.user.organizationId,
      dto.locationId,
    );
    return new SuccessResponseObject('Location switched successfully', data);
  }
}
