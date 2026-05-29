import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';

export class CreateInvitationDto {
  @ApiProperty({ example: 'jane@acme.com', description: 'Email to invite' })
  email: string;

  @ApiProperty({ enum: RoleName, example: RoleName.CASHIER, description: 'Role to assign' })
  role: RoleName;

  @ApiPropertyOptional({ example: 'uuid', description: 'Location to assign the user to' })
  locationId?: string;
}

export class ListInvitationsQueryDto {
  @ApiPropertyOptional({ example: 1 })
  page?: number;

  @ApiPropertyOptional({ example: 50 })
  limit?: number;
}
