import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Request,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiBody,
  ApiOkResponse,
  ApiCreatedResponse,
} from '@nestjs/swagger';
import { BrandsService } from './brands.service';
import { BodySchema, QuerySchema, ParamSchema } from '@common/joi';
import { SuccessResponseObject, PaginatedSuccessResponseObject } from '@common/utils';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/roles.enum';
import {
  brandIdParamSchema,
  listBrandsQuerySchema,
  createBrandSchema,
  updateBrandSchema,
} from './schema/req.schema';
import { CreateBrandDto, UpdateBrandDto, ListBrandsQueryDto } from './dto/req.dto';
import { BrandResDto, BrandsListResDto } from './dto/res.dto';

@ApiTags('Brands')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('brands')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Get()
  @Roles(Role.CASHIER)
  @QuerySchema(listBrandsQuerySchema)
  @ApiOperation({ summary: 'List all brands' })
  @ApiOkResponse({ type: BrandsListResDto })
  async findAll(@Query() query: ListBrandsQueryDto, @Request() req: any) {
    const result = await this.brandsService.findAll(
      req.user.organizationId,
      query.search,
      query.page,
      query.limit,
    );
    return new PaginatedSuccessResponseObject('Brands retrieved successfully', result.data, {
      page: result.meta.page,
      pages: result.meta.pages,
      size: result.meta.limit,
      total: result.meta.total,
    });
  }

  @Get(':id')
  @Roles(Role.CASHIER)
  @ParamSchema(brandIdParamSchema)
  @ApiOperation({ summary: 'Get a brand by ID' })
  @ApiOkResponse({ type: BrandResDto })
  async findOne(@Param('id') id: string, @Request() req: any) {
    const data = await this.brandsService.findOne(id, req.user.organizationId);
    return new SuccessResponseObject('Brand retrieved successfully', data);
  }

  @Post()
  @Roles(Role.MANAGER)
  @BodySchema(createBrandSchema)
  @ApiOperation({ summary: 'Create a new brand' })
  @ApiBody({ type: CreateBrandDto })
  @ApiCreatedResponse({ type: BrandResDto })
  async create(@Body() dto: CreateBrandDto, @Request() req: any) {
    const data = await this.brandsService.create(req.user.organizationId, dto);
    return new SuccessResponseObject('Brand created successfully', data);
  }

  @Patch(':id')
  @Roles(Role.MANAGER)
  @ParamSchema(brandIdParamSchema)
  @BodySchema(updateBrandSchema)
  @ApiOperation({ summary: 'Update a brand' })
  @ApiBody({ type: UpdateBrandDto })
  @ApiOkResponse({ type: BrandResDto })
  async update(@Param('id') id: string, @Body() dto: UpdateBrandDto, @Request() req: any) {
    const data = await this.brandsService.update(id, req.user.organizationId, dto);
    return new SuccessResponseObject('Brand updated successfully', data);
  }

  @Delete(':id')
  @Roles(Role.OWNER)
  @ParamSchema(brandIdParamSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deactivate a brand' })
  @ApiOkResponse({ type: BrandResDto })
  async remove(@Param('id') id: string, @Request() req: any) {
    await this.brandsService.remove(id, req.user.organizationId);
    return new SuccessResponseObject('Brand deleted successfully', null);
  }
}
