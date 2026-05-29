import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BaseResponseDto, PaginatedResponseDto } from '@config/swagger.config';

export class LocationDataDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'uuid' })
  organizationId: string;

  @ApiProperty({ example: 'Lagos Branch' })
  name: string;

  @ApiPropertyOptional({ nullable: true })
  logoUrl: string | null;

  @ApiPropertyOptional({ nullable: true })
  phone: string | null;

  @ApiPropertyOptional({ nullable: true })
  email: string | null;

  @ApiPropertyOptional({ nullable: true })
  addressStreet: string | null;

  @ApiPropertyOptional({ nullable: true })
  addressCity: string | null;

  @ApiPropertyOptional({ nullable: true })
  addressState: string | null;

  @ApiPropertyOptional({ nullable: true })
  addressCountry: string | null;

  @ApiPropertyOptional({ nullable: true })
  addressPostalCode: string | null;

  @ApiPropertyOptional({ nullable: true })
  taxRegistrationNumber: string | null;

  @ApiProperty({ example: 'NGN' })
  currencyCode: string;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty()
  createdAt: Date;
}

export class LocationResDto extends BaseResponseDto {
  @ApiProperty({ type: LocationDataDto })
  data: LocationDataDto;
}

export class LocationsListResDto extends BaseResponseDto {
  @ApiProperty({ type: [LocationDataDto] })
  data: LocationDataDto[];
}

class LocationUserDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'John' })
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  lastName: string;

  @ApiProperty({ example: 'john@acme.com' })
  email: string;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  createdAt: Date;
}

export class LocationUserDataDto {
  @ApiProperty({ example: 'uuid' })
  assignmentId: string;

  @ApiProperty()
  assignedAt: Date;

  @ApiProperty({ example: 'CASHIER', enum: ['CASHIER', 'MANAGER', 'OWNER', 'SUPER_ADMIN'] })
  role: string;

  @ApiProperty({ type: LocationUserDto })
  user: LocationUserDto;
}

export class LocationUsersListResDto extends PaginatedResponseDto {
  @ApiProperty({ type: [LocationUserDataDto] })
  data: LocationUserDataDto[];
}
