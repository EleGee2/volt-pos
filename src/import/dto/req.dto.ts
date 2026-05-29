import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ImportProductDto {
  @ApiProperty({ example: 'https://bucket.s3.amazonaws.com/products.csv', description: 'HTTPS URL of the CSV file in S3' })
  fileUrl: string;

  @ApiPropertyOptional({ enum: ['set', 'increment'], default: 'set', description: 'set: overwrite existing stock; increment: add to existing stock' })
  quantityMode?: 'set' | 'increment';
}

export class ListImportJobsQueryDto {
  @ApiPropertyOptional({ example: 'product', description: 'Filter by entity type' })
  entityType?: string;

  @ApiPropertyOptional({ example: 1 })
  page?: number;

  @ApiPropertyOptional({ example: 50 })
  limit?: number;
}

export class ImportJobErrorsQueryDto {
  @ApiPropertyOptional({ example: 1 })
  page?: number;

  @ApiPropertyOptional({ example: 50 })
  limit?: number;
}
