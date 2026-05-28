import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBrandDto {
  @ApiProperty({ example: 'Nike', description: 'Brand name' })
  name: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/nike.png', description: 'Logo image URL' })
  logoUrl?: string;

  @ApiPropertyOptional({ example: 'https://nike.com', description: 'Brand website' })
  website?: string;
}

export class UpdateBrandDto {
  @ApiPropertyOptional({ example: 'Nike' })
  name?: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/nike.png' })
  logoUrl?: string;

  @ApiPropertyOptional({ example: 'https://nike.com' })
  website?: string;

  @ApiPropertyOptional({ example: true })
  isActive?: boolean;
}

export class ListBrandsQueryDto {
  @ApiPropertyOptional({ example: 'Nike', description: 'Search by name' })
  search?: string;

  @ApiPropertyOptional({ example: 1 })
  page?: number;

  @ApiPropertyOptional({ example: 50 })
  limit?: number;
}
