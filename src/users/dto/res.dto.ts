import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginatedResponseDto } from '@config/swagger.config';

class UserLocationDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Lagos Branch' })
  name: string;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiPropertyOptional({ nullable: true })
  addressCity: string | null;

  @ApiPropertyOptional({ nullable: true })
  addressState: string | null;

  @ApiProperty({ example: 'NGN' })
  currencyCode: string;
}

export class UserLocationDataDto {
  @ApiProperty({ example: 'uuid' })
  assignmentId: string;

  @ApiProperty()
  assignedAt: Date;

  @ApiProperty({ type: UserLocationDto })
  location: UserLocationDto;
}

export class UserLocationsListResDto extends PaginatedResponseDto {
  @ApiProperty({ type: [UserLocationDataDto] })
  data: UserLocationDataDto[];
}
