import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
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
import { CategoriesService } from './categories.service';
import { BodySchema, ParamSchema } from '@common/joi';
import { SuccessResponseObject } from '@common/utils';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/roles.enum';
import {
  categoryIdParamSchema,
  createCategorySchema,
  updateCategorySchema,
} from './schema/req.schema';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/req.dto';
import { CategoryResDto, CategoriesListResDto } from './dto/res.dto';

@ApiTags('Categories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @Roles(Role.CASHIER)
  @ApiOperation({ summary: 'List all categories' })
  @ApiOkResponse({ type: CategoriesListResDto })
  async findAll() {
    const data = await this.categoriesService.findAll();
    return new SuccessResponseObject('Categories retrieved successfully', data);
  }

  @Get(':id')
  @Roles(Role.CASHIER)
  @ParamSchema(categoryIdParamSchema)
  @ApiOperation({ summary: 'Get a category by ID' })
  @ApiOkResponse({ type: CategoryResDto })
  async findOne(@Param('id') id: string) {
    const data = await this.categoriesService.findOne(id);
    return new SuccessResponseObject('Category retrieved successfully', data);
  }

  @Post()
  @Roles(Role.MANAGER)
  @BodySchema(createCategorySchema)
  @ApiOperation({ summary: 'Create a new category' })
  @ApiBody({ type: CreateCategoryDto })
  @ApiCreatedResponse({ type: CategoryResDto })
  async create(@Body() dto: CreateCategoryDto) {
    const data = await this.categoriesService.create(dto.name);
    return new SuccessResponseObject('Category created successfully', data);
  }

  @Patch(':id')
  @Roles(Role.MANAGER)
  @ParamSchema(categoryIdParamSchema)
  @BodySchema(updateCategorySchema)
  @ApiOperation({ summary: 'Update a category' })
  @ApiBody({ type: UpdateCategoryDto })
  @ApiOkResponse({ type: CategoryResDto })
  async update(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    const data = await this.categoriesService.update(id, dto.name!);
    return new SuccessResponseObject('Category updated successfully', data);
  }

  @Delete(':id')
  @Roles(Role.OWNER)
  @ParamSchema(categoryIdParamSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a category' })
  @ApiOkResponse({ type: CategoryResDto })
  async remove(@Param('id') id: string) {
    const data = await this.categoriesService.remove(id);
    return new SuccessResponseObject('Category deleted successfully', data);
  }
}
