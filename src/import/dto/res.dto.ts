import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BaseResponseDto, PaginatedResponseDto } from '@config/swagger.config';

export class ImportJobDataDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'uuid' })
  organizationId: string;

  @ApiProperty({ example: 'uuid' })
  requestedById: string;

  @ApiProperty({ example: 'product' })
  entityType: string;

  @ApiProperty({ example: 'https://bucket.s3.amazonaws.com/products.csv' })
  fileUrl: string;

  @ApiProperty({ example: 'PROCESSING', enum: ['PENDING', 'CHUNKING', 'PROCESSING', 'COMPLETED', 'FAILED'] })
  status: string;

  @ApiProperty({ example: 1000 })
  totalRows: number;

  @ApiProperty({ example: 500 })
  processedRows: number;

  @ApiProperty({ example: 480 })
  createdCount: number;

  @ApiProperty({ example: 15 })
  updatedCount: number;

  @ApiProperty({ example: 3 })
  skippedCount: number;

  @ApiProperty({ example: 2 })
  errorCount: number;

  @ApiProperty({ enum: ['set', 'increment'], example: 'set' })
  quantityMode: string;

  @ApiPropertyOptional({ nullable: true })
  completedAt: Date | null;

  @ApiProperty()
  createdAt: Date;
}

export class ImportJobResDto extends BaseResponseDto {
  @ApiProperty({ type: ImportJobDataDto })
  data: ImportJobDataDto;
}

export class ImportJobsListResDto extends PaginatedResponseDto {
  @ApiProperty({ type: [ImportJobDataDto] })
  data: ImportJobDataDto[];
}

export class ImportJobErrorDataDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'uuid' })
  jobId: string;

  @ApiProperty({ example: 42 })
  row: number;

  @ApiProperty({ example: 'SKU-001' })
  sku: string;

  @ApiProperty({ example: 'Missing required field: sellingPrice' })
  reason: string;
}

export class ImportJobErrorsListResDto extends PaginatedResponseDto {
  @ApiProperty({ type: [ImportJobErrorDataDto] })
  data: ImportJobErrorDataDto[];
}
