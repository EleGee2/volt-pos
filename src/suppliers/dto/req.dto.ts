import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSupplierDto {
  @ApiProperty({ example: 'Acme Distributors', description: 'Supplier name' })
  name: string;

  @ApiPropertyOptional({ example: 'John Smith' })
  contactName?: string;

  @ApiPropertyOptional({ example: '+2348001234567' })
  phone?: string;

  @ApiPropertyOptional({ example: 'orders@acme.com' })
  email?: string;

  @ApiPropertyOptional({ example: '5 Industrial Ave' })
  addressStreet?: string;

  @ApiPropertyOptional({ example: 'Kano' })
  addressCity?: string;

  @ApiPropertyOptional({ example: 'Kano State' })
  addressState?: string;

  @ApiPropertyOptional({ example: 'Nigeria' })
  addressCountry?: string;

  @ApiPropertyOptional({ example: '700001' })
  addressPostalCode?: string;

  @ApiPropertyOptional({ example: 'TIN123456' })
  taxRegistrationNumber?: string;

  @ApiPropertyOptional({ example: 'https://acme.com' })
  website?: string;

  @ApiPropertyOptional({ example: 'Net-30 payment terms' })
  notes?: string;
}

export class UpdateSupplierDto {
  @ApiPropertyOptional({ example: 'Acme Distributors' })
  name?: string;

  @ApiPropertyOptional({ example: 'John Smith' })
  contactName?: string;

  @ApiPropertyOptional({ example: '+2348001234567' })
  phone?: string;

  @ApiPropertyOptional({ example: 'orders@acme.com' })
  email?: string;

  @ApiPropertyOptional({ example: '5 Industrial Ave' })
  addressStreet?: string;

  @ApiPropertyOptional({ example: 'Kano' })
  addressCity?: string;

  @ApiPropertyOptional({ example: 'Kano State' })
  addressState?: string;

  @ApiPropertyOptional({ example: 'Nigeria' })
  addressCountry?: string;

  @ApiPropertyOptional({ example: '700001' })
  addressPostalCode?: string;

  @ApiPropertyOptional({ example: 'TIN123456' })
  taxRegistrationNumber?: string;

  @ApiPropertyOptional({ example: 'https://acme.com' })
  website?: string;

  @ApiPropertyOptional({ example: 'Net-30 payment terms' })
  notes?: string;

  @ApiPropertyOptional({ example: true })
  isActive?: boolean;
}

export class ListSuppliersQueryDto {
  @ApiPropertyOptional({ example: 'Acme', description: 'Search by name or contact' })
  search?: string;

  @ApiPropertyOptional({ example: 1 })
  page?: number;

  @ApiPropertyOptional({ example: 50 })
  limit?: number;
}
