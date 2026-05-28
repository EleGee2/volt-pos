import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BaseResponseDto, PaginatedResponseDto } from '@config/swagger.config';

export class BrandDataDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'uuid' })
  organizationId: string;

  @ApiProperty({ example: 'Nike' })
  name: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/nike.png', nullable: true })
  logoUrl: string | null;

  @ApiPropertyOptional({ example: 'https://nike.com', nullable: true })
  website: string | null;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty()
  createdAt: Date;
}

export class BrandResDto extends BaseResponseDto {
  @ApiProperty({ type: BrandDataDto })
  data: BrandDataDto;
}

export class BrandsListResDto extends PaginatedResponseDto {
  @ApiProperty({ type: [BrandDataDto] })
  data: BrandDataDto[];
}
