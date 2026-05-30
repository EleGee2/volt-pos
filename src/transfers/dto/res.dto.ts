import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BaseResponseDto, PaginatedResponseDto } from '@config/swagger.config';

export class TransferItemResDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'uuid' })
  productId: string;

  @ApiPropertyOptional({ example: 'Coca-Cola 50cl' })
  productName?: string;

  @ApiPropertyOptional({ example: 'COKE-50CL' })
  productSku?: string;

  @ApiProperty({ example: 10.0 })
  qtyDispatched: number;

  @ApiPropertyOptional({ nullable: true, example: 9.0 })
  qtyReceived: number | null;
}

export class TransferResDataDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'TRN-2026-A4B7K2' })
  referenceNumber: string;

  @ApiProperty({ enum: ['DRAFT', 'IN_TRANSIT', 'RECEIVED', 'CANCELLED'], example: 'DRAFT' })
  status: string;

  @ApiProperty({ example: 'uuid' })
  sourceLocationId: string;

  @ApiPropertyOptional({ example: 'Main Branch' })
  sourceLocationName?: string;

  @ApiProperty({ example: 'uuid' })
  destLocationId: string;

  @ApiPropertyOptional({ example: 'Annex Store' })
  destLocationName?: string;

  @ApiPropertyOptional({ nullable: true })
  notes: string | null;

  @ApiProperty({ example: 'uuid' })
  createdById: string;

  @ApiPropertyOptional({ nullable: true })
  dispatchedAt: Date | null;

  @ApiPropertyOptional({ nullable: true })
  receivedAt: Date | null;

  @ApiProperty()
  createdAt: Date;

  @ApiPropertyOptional({ type: [TransferItemResDto] })
  items?: TransferItemResDto[];
}

export class TransferResDto extends BaseResponseDto {
  @ApiProperty({ type: TransferResDataDto })
  data: TransferResDataDto;
}

export class TransfersListResDto extends PaginatedResponseDto {
  @ApiProperty({ type: [TransferResDataDto] })
  data: TransferResDataDto[];
}
