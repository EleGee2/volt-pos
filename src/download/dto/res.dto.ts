import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BaseResponseDto, PaginatedResponseDto } from '@config/swagger.config';

export class QueueDownloadResDataDto {
  @ApiProperty({ example: 'uuid' })
  downloadId: string;
}

export class QueueDownloadResDto extends BaseResponseDto {
  @ApiProperty({ type: QueueDownloadResDataDto })
  data: QueueDownloadResDataDto;
}

export class DownloadStatusDto {
  @ApiProperty({ example: 'uuid' })
  id?: string;

  @ApiProperty({ example: 'PROCESSING', enum: ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'] })
  status: string;

  @ApiProperty({ example: 1500 })
  totalRows: number;

  @ApiProperty({ example: 500 })
  processedRows: number;

  @ApiPropertyOptional({ nullable: true, example: 'https://s3.amazonaws.com/...' })
  fileUrl?: string | null;

  @ApiPropertyOptional({ nullable: true })
  expiresAt?: Date | null;

  @ApiPropertyOptional({ nullable: true })
  errorMessage?: string | null;
}

export class DownloadStatusResDto extends BaseResponseDto {
  @ApiProperty({ type: DownloadStatusDto })
  data: DownloadStatusDto;
}

export class DownloadListResDto extends PaginatedResponseDto {
  @ApiProperty({ type: [DownloadStatusDto] })
  data: DownloadStatusDto[];
}
