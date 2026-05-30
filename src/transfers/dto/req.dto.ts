import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TransferItemDto {
  @ApiProperty({ example: 'uuid' })
  productId: string;

  @ApiProperty({ example: 10.0, description: 'Quantity to transfer (must be > 0)' })
  qtyDispatched: number;
}

export class CreateTransferDto {
  @ApiProperty({ example: 'uuid', description: 'Source location ID' })
  sourceLocationId: string;

  @ApiProperty({ example: 'uuid', description: 'Destination location ID' })
  destLocationId: string;

  @ApiPropertyOptional({ example: 'Weekly replenishment for Annex Store' })
  notes?: string;

  @ApiProperty({ type: [TransferItemDto] })
  items: TransferItemDto[];
}

export class UpdateTransferDto {
  @ApiPropertyOptional({ example: 'Updated notes' })
  notes?: string;

  @ApiPropertyOptional({ type: [TransferItemDto] })
  items?: TransferItemDto[];
}

export class ReceiveItemDto {
  @ApiProperty({ example: 'uuid' })
  productId: string;

  @ApiProperty({ example: 9.0, description: 'Actual quantity received (>= 0)' })
  qtyReceived: number;
}

export class ReceiveTransferDto {
  @ApiProperty({ type: [ReceiveItemDto] })
  items: ReceiveItemDto[];
}

export class ListTransfersQueryDto {
  @ApiPropertyOptional({ enum: ['DRAFT', 'IN_TRANSIT', 'RECEIVED', 'CANCELLED'] })
  status?: string;

  @ApiPropertyOptional({ example: 'uuid' })
  sourceLocationId?: string;

  @ApiPropertyOptional({ example: 'uuid' })
  destLocationId?: string;

  @ApiPropertyOptional({ example: 1 })
  page?: number;

  @ApiPropertyOptional({ example: 50 })
  limit?: number;
}
