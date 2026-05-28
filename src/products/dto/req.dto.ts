import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UnitOfMeasure } from '@prisma/client';

export class CreateProductDto {
  @ApiProperty({ example: 'Coca-Cola 50cl' })
  name: string;

  @ApiProperty({ example: 'COKE-50CL', description: 'Stock keeping unit' })
  sku: string;

  @ApiPropertyOptional({ example: '8901234567890' })
  barcode?: string;

  @ApiPropertyOptional({ example: 'uuid' })
  categoryId?: string;

  @ApiProperty({ enum: UnitOfMeasure, example: UnitOfMeasure.PIECE })
  unitOfMeasure: UnitOfMeasure;

  @ApiProperty({ example: 150, description: 'Cost price in base currency units' })
  costPrice: number;

  @ApiProperty({ example: 200, description: 'Selling price in base currency units' })
  sellingPrice: number;

  @ApiPropertyOptional({ example: 7.5, description: 'Tax rate %; -1 means inherit org default' })
  taxRate?: number;

  @ApiPropertyOptional({ example: 10 })
  reorderLevel?: number;

  @ApiPropertyOptional({ example: false })
  isBundle?: boolean;

  @ApiPropertyOptional({ example: 'Chilled carbonated beverage' })
  description?: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/coke.png' })
  imageUrl?: string;

  @ApiPropertyOptional({ example: 1 })
  minSaleQty?: number;

  @ApiPropertyOptional({ example: { flavour: 'original', size: '50cl' } })
  attributes?: Record<string, unknown>;

  @ApiPropertyOptional({ example: 'uuid', description: 'Parent product ID for variants' })
  parentProductId?: string;

  @ApiPropertyOptional({ example: 'Original 50cl' })
  variantLabel?: string;

  @ApiPropertyOptional({ example: 'uuid' })
  brandId?: string;

  @ApiPropertyOptional({ example: 'uuid' })
  supplierId?: string;
}

export class UpdateProductDto {
  @ApiPropertyOptional({ example: 'Coca-Cola 50cl' })
  name?: string;

  @ApiPropertyOptional({ example: '8901234567890' })
  barcode?: string;

  @ApiPropertyOptional({ example: 'uuid' })
  categoryId?: string;

  @ApiPropertyOptional({ enum: UnitOfMeasure })
  unitOfMeasure?: UnitOfMeasure;

  @ApiPropertyOptional({ example: 150 })
  costPrice?: number;

  @ApiPropertyOptional({ example: 200 })
  sellingPrice?: number;

  @ApiPropertyOptional({ example: 7.5 })
  taxRate?: number;

  @ApiPropertyOptional({ example: 10 })
  reorderLevel?: number;

  @ApiPropertyOptional({ example: true })
  isActive?: boolean;

  @ApiPropertyOptional({ example: false })
  isBundle?: boolean;

  @ApiPropertyOptional({ example: 'Chilled carbonated beverage' })
  description?: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/coke.png' })
  imageUrl?: string;

  @ApiPropertyOptional({ example: 1 })
  minSaleQty?: number;

  @ApiPropertyOptional({ example: { flavour: 'original' } })
  attributes?: Record<string, unknown>;

  @ApiPropertyOptional({ example: 'Original 50cl' })
  variantLabel?: string;

  @ApiPropertyOptional({ example: 'uuid' })
  brandId?: string;

  @ApiPropertyOptional({ example: 'uuid' })
  supplierId?: string;

  @ApiPropertyOptional({ example: 'uuid', description: 'Manager ID required when selling below cost' })
  managerId?: string;

  @ApiPropertyOptional({ example: '1234', description: 'Manager PIN for below-cost price override' })
  managerPin?: string;
}

export class ListProductsQueryDto {
  @ApiPropertyOptional({ example: 'Coca-Cola' })
  search?: string;

  @ApiPropertyOptional({ example: 'uuid' })
  categoryId?: string;

  @ApiPropertyOptional({ example: 'uuid' })
  brandId?: string;

  @ApiPropertyOptional({ example: 'uuid' })
  supplierId?: string;

  @ApiPropertyOptional({ example: false, description: 'Return only parent products' })
  parentOnly?: boolean;

  @ApiPropertyOptional({ example: 1 })
  page?: number;

  @ApiPropertyOptional({ example: 50 })
  limit?: number;
}

export class AddBundleComponentDto {
  @ApiProperty({ example: 'uuid', description: 'Component product ID' })
  componentProductId: string;

  @ApiProperty({ example: 2, description: 'Quantity of this component in the bundle' })
  quantity: number;
}

export class ImportProductDto {
  @ApiProperty({ example: 'https://bucket.s3.amazonaws.com/products.csv', description: 'S3 URL of the CSV file' })
  fileUrl: string;
}
