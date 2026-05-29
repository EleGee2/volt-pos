import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateLocationDto {
  @ApiProperty({ example: 'Lagos Branch', description: 'Location name' })
  name: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/logo.png' })
  logoUrl?: string;

  @ApiPropertyOptional({ example: '+2348001234567' })
  phone?: string;

  @ApiPropertyOptional({ example: 'lagos@acme.com' })
  email?: string;

  @ApiPropertyOptional({ example: '1 Victoria Island' })
  addressStreet?: string;

  @ApiPropertyOptional({ example: 'Lagos' })
  addressCity?: string;

  @ApiPropertyOptional({ example: 'Lagos State' })
  addressState?: string;

  @ApiPropertyOptional({ example: 'Nigeria' })
  addressCountry?: string;

  @ApiPropertyOptional({ example: '100001' })
  addressPostalCode?: string;

  @ApiPropertyOptional({ example: 'RC123456' })
  taxRegistrationNumber?: string;

  @ApiPropertyOptional({ example: 'NGN', description: 'ISO 4217 currency code' })
  currencyCode?: string;
}

export class UpdateLocationDto {
  @ApiPropertyOptional({ example: 'Lagos Branch' })
  name?: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/logo.png' })
  logoUrl?: string;

  @ApiPropertyOptional({ example: '+2348001234567' })
  phone?: string;

  @ApiPropertyOptional({ example: 'lagos@acme.com' })
  email?: string;

  @ApiPropertyOptional({ example: '1 Victoria Island' })
  addressStreet?: string;

  @ApiPropertyOptional({ example: 'Lagos' })
  addressCity?: string;

  @ApiPropertyOptional({ example: 'Lagos State' })
  addressState?: string;

  @ApiPropertyOptional({ example: 'Nigeria' })
  addressCountry?: string;

  @ApiPropertyOptional({ example: '100001' })
  addressPostalCode?: string;

  @ApiPropertyOptional({ example: 'RC123456' })
  taxRegistrationNumber?: string;

  @ApiPropertyOptional({ example: 'NGN' })
  currencyCode?: string;

  @ApiPropertyOptional({ example: true })
  isActive?: boolean;
}

export class AssignUserDto {
  @ApiProperty({ example: 'uuid', description: 'ID of the user to assign' })
  userId: string;

  @ApiProperty({ enum: ['CASHIER', 'MANAGER'], example: 'CASHIER', description: "User's role at this location" })
  role: 'CASHIER' | 'MANAGER';
}

export class ListLocationUsersQueryDto {
  @ApiPropertyOptional({ example: 1 })
  page?: number;

  @ApiPropertyOptional({ example: 50 })
  limit?: number;
}
