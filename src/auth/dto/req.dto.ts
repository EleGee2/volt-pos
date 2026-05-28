import { ApiProperty } from '@nestjs/swagger';

export class SignupDto {
  @ApiProperty({ example: 'Acme Corp' })
  organizationName: string;

  @ApiProperty({ example: 'Main Branch' })
  locationName: string;

  @ApiProperty({ example: 'John' })
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  lastName: string;

  @ApiProperty({ example: 'john@acme.com' })
  email: string;

  @ApiProperty({ example: 'password123', minLength: 8 })
  password: string;
}

export class LoginDto {
  @ApiProperty({ example: 'john@acme.com' })
  email: string;

  @ApiProperty({ example: 'password123' })
  password: string;
}

export class RefreshTokenDto {
  @ApiProperty({ description: 'JWT refresh token' })
  refreshToken: string;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'john@acme.com' })
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty({ example: 'john@acme.com' })
  email: string;

  @ApiProperty({ description: 'Reset token from email' })
  token: string;

  @ApiProperty({ example: 'newpassword123', minLength: 8 })
  newPassword: string;
}

export class AcceptInvitationDto {
  @ApiProperty({ example: 'john@acme.com' })
  email: string;

  @ApiProperty({ description: 'Invitation token' })
  token: string;

  @ApiProperty({ example: 'John' })
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  lastName: string;

  @ApiProperty({ example: 'password123', minLength: 8 })
  password: string;
}

export class ChangePasswordDto {
  @ApiProperty({ example: 'currentpass123' })
  currentPassword: string;

  @ApiProperty({ example: 'newpassword123', minLength: 8 })
  newPassword: string;
}

export class SwitchLocationDto {
  @ApiProperty({ example: 'uuid', description: 'ID of the location to switch to' })
  locationId: string;
}
