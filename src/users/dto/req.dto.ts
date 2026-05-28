import { ApiPropertyOptional } from '@nestjs/swagger';

export class ListUserLocationsQueryDto {
  @ApiPropertyOptional({ example: 1 })
  page?: number;

  @ApiPropertyOptional({ example: 50 })
  limit?: number;
}
