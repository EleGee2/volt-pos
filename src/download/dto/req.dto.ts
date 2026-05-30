import { ApiPropertyOptional } from '@nestjs/swagger';

export class ExportFiltersDto {
  @ApiPropertyOptional({ example: 'uuid', description: 'Filter products by inventory location' })
  locationId?: string;

  @ApiPropertyOptional({ example: true, description: 'Filter products by active status' })
  isActive?: boolean;

  @ApiPropertyOptional({ example: '2024-01-01', description: 'ISO date — createdAt ≥ dateFrom' })
  dateFrom?: string;

  @ApiPropertyOptional({ example: '2024-12-31', description: 'ISO date — createdAt ≤ dateTo' })
  dateTo?: string;
}

export class QueueDownloadDto {
  @ApiPropertyOptional({ type: ExportFiltersDto })
  filters?: ExportFiltersDto;

  @ApiPropertyOptional({
    type: [String],
    description: 'Columns to include. Omit or send [] to include all columns.',
    example: ['sku', 'name', 'sellingPrice'],
  })
  columns?: string[];
}

export class ListDownloadsQueryDto {
  @ApiPropertyOptional({ enum: ['product', 'customer'], description: 'Filter by entity type' })
  entityType?: string;

  @ApiPropertyOptional({ example: 1 })
  page?: number;

  @ApiPropertyOptional({ example: 50 })
  limit?: number;
}
