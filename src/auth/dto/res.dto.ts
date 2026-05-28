import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BaseResponseDto } from '@config/swagger.config';
import { UserRole } from '@prisma/client';

export class AuthUserDto {
  @ApiProperty({ example: 'uuid' })
  sub: string;

  @ApiProperty({ example: 'john@acme.com' })
  email: string;

  @ApiProperty({ example: 'OWNER' })
  role: string;

  @ApiPropertyOptional({ example: 'uuid', nullable: true })
  organizationId: string | null;

  @ApiPropertyOptional({ example: 'uuid', nullable: true })
  locationId: string | null;
}

export class AuthTokenDataDto {
  @ApiProperty({ description: 'JWT access token' })
  accessToken: string;

  @ApiProperty({ description: 'JWT refresh token' })
  refreshToken: string;

  @ApiPropertyOptional({ type: AuthUserDto })
  user?: AuthUserDto;
}

export class AuthTokenResDto extends BaseResponseDto {
  @ApiProperty({ type: AuthTokenDataDto })
  data: AuthTokenDataDto;
}

export class ProfileDataDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'john@acme.com' })
  email: string;

  @ApiProperty({ example: 'John' })
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  lastName: string;

  @ApiProperty({ enum: UserRole, example: UserRole.OWNER })
  role: UserRole;

  @ApiPropertyOptional({ example: 'uuid', nullable: true })
  organizationId: string | null;
}

export class ProfileResDto extends BaseResponseDto {
  @ApiProperty({ type: ProfileDataDto })
  data: ProfileDataDto;
}

export class MessageResDto extends BaseResponseDto {
  @ApiPropertyOptional({ nullable: true, example: null, type: Object })
  data?: null;
}

export class SwitchLocationDataDto {
  @ApiProperty({ description: 'JWT access token scoped to the selected location' })
  accessToken: string;

  @ApiProperty({ description: 'JWT refresh token' })
  refreshToken: string;

  @ApiProperty({ example: 'uuid' })
  locationId: string;
}

export class SwitchLocationResDto extends BaseResponseDto {
  @ApiProperty({ type: SwitchLocationDataDto })
  data: SwitchLocationDataDto;
}

export class LocationDataDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Main Branch' })
  name: string;

  @ApiPropertyOptional({ nullable: true })
  addressCity: string | null;

  @ApiPropertyOptional({ nullable: true })
  addressState: string | null;
}

export class LocationListResDto extends BaseResponseDto {
  @ApiProperty({ type: [LocationDataDto] })
  data: LocationDataDto[];
}
