import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BaseResponseDto, PaginatedResponseDto } from '@config/swagger.config';

export class SupplierDataDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'uuid' })
  organizationId: string;

  @ApiProperty({ example: 'Acme Distributors' })
  name: string;

  @ApiPropertyOptional({ nullable: true })
  contactName: string | null;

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

  @ApiPropertyOptional({ nullable: true })
  website: string | null;

  @ApiPropertyOptional({ nullable: true })
  notes: string | null;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty()
  createdAt: Date;
}

export class SupplierResDto extends BaseResponseDto {
  @ApiProperty({ type: SupplierDataDto })
  data: SupplierDataDto;
}

export class SuppliersListResDto extends PaginatedResponseDto {
  @ApiProperty({ type: [SupplierDataDto] })
  data: SupplierDataDto[];
}
