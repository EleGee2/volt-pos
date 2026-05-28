import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UnitOfMeasure } from '@prisma/client';
import { BaseResponseDto, PaginatedResponseDto } from '@config/swagger.config';

export class ProductDataDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'uuid' })
  organizationId: string;

  @ApiProperty({ example: 'Coca-Cola 50cl' })
  name: string;

  @ApiProperty({ example: 'COKE-50CL' })
  sku: string;

  @ApiPropertyOptional({ nullable: true })
  barcode: string | null;

  @ApiPropertyOptional({ nullable: true })
  categoryId: string | null;

  @ApiProperty({ enum: UnitOfMeasure })
  unitOfMeasure: UnitOfMeasure;

  @ApiProperty({ example: '150.00' })
  costPrice: string;

  @ApiProperty({ example: '200.00' })
  sellingPrice: string;

  @ApiProperty({ example: '7.50' })
  taxRate: string;

  @ApiProperty({ example: '10.00' })
  reorderLevel: string;

  @ApiProperty({ example: false })
  isBundle: boolean;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiPropertyOptional({ nullable: true })
  description: string | null;

  @ApiPropertyOptional({ nullable: true })
  imageUrl: string | null;

  @ApiProperty({ example: '1.00' })
  minSaleQty: string;

  @ApiPropertyOptional({ nullable: true })
  attributes: Record<string, unknown> | null;

  @ApiPropertyOptional({ nullable: true })
  parentProductId: string | null;

  @ApiPropertyOptional({ nullable: true })
  variantLabel: string | null;

  @ApiPropertyOptional({ nullable: true })
  brandId: string | null;

  @ApiPropertyOptional({ nullable: true })
  supplierId: string | null;

  @ApiProperty()
  createdAt: Date;
}

export class ProductResDto extends BaseResponseDto {
  @ApiProperty({ type: ProductDataDto })
  data: ProductDataDto;
}

export class ProductsListResDto extends PaginatedResponseDto {
  @ApiProperty({ type: [ProductDataDto] })
  data: ProductDataDto[];
}

export class ImportJobDataDto {
  @ApiProperty({ example: '42' })
  jobId: string | undefined;
}

export class ImportJobResDto extends BaseResponseDto {
  @ApiProperty({ type: ImportJobDataDto })
  data: ImportJobDataDto;
}
