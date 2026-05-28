import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { BaseResponseDto, PaginatedResponseDto } from '@config/swagger.config';

class InviterDto {
  @ApiProperty({ example: 'Jane' })
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  lastName: string;

  @ApiProperty({ example: 'jane@acme.com' })
  email: string;
}

class InvitationLocationDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Lagos Branch' })
  name: string;
}

export class InvitationDataDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'uuid' })
  organizationId: string;

  @ApiPropertyOptional({ example: 'uuid', nullable: true })
  locationId: string | null;

  @ApiProperty({ example: 'jane@acme.com' })
  email: string;

  @ApiProperty({ enum: UserRole, example: UserRole.CASHIER })
  role: UserRole;

  @ApiProperty()
  expiresAt: Date;

  @ApiPropertyOptional({ nullable: true })
  acceptedAt: Date | null;

  @ApiProperty({ example: 'uuid' })
  invitedBy: string;

  @ApiProperty()
  createdAt: Date;

  @ApiPropertyOptional({ type: InviterDto })
  inviter?: InviterDto;

  @ApiPropertyOptional({ type: InvitationLocationDto, nullable: true })
  location?: InvitationLocationDto | null;
}

export class InvitationResDto extends BaseResponseDto {
  @ApiProperty({ type: InvitationDataDto })
  data: InvitationDataDto;
}

export class InvitationsListResDto extends PaginatedResponseDto {
  @ApiProperty({ type: [InvitationDataDto] })
  data: InvitationDataDto[];
}
