import { ApiProperty } from '@nestjs/swagger';
import { BaseResponseDto } from '@config/swagger.config';

export class CategoryDataDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Electronics' })
  name: string;
}

export class CategoryResDto extends BaseResponseDto {
  @ApiProperty({ type: CategoryDataDto })
  data: CategoryDataDto;
}

export class CategoriesListResDto extends BaseResponseDto {
  @ApiProperty({ type: [CategoryDataDto] })
  data: CategoryDataDto[];
}
