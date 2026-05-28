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
import { SuppliersService } from './suppliers.service';
import { BodySchema, QuerySchema, ParamSchema } from '@common/joi';
import { SuccessResponseObject, PaginatedSuccessResponseObject } from '@common/utils';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/roles.enum';
import {
  supplierIdParamSchema,
  listSuppliersQuerySchema,
  createSupplierSchema,
  updateSupplierSchema,
} from './schema/req.schema';
import { CreateSupplierDto, UpdateSupplierDto, ListSuppliersQueryDto } from './dto/req.dto';
import { SupplierResDto, SuppliersListResDto } from './dto/res.dto';

@ApiTags('Suppliers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Get()
  @Roles(Role.MANAGER)
  @QuerySchema(listSuppliersQuerySchema)
  @ApiOperation({ summary: 'List all suppliers' })
  @ApiOkResponse({ type: SuppliersListResDto })
  async findAll(@Query() query: ListSuppliersQueryDto, @Request() req: any) {
    const result = await this.suppliersService.findAll(
      req.user.organizationId,
      query.search,
      query.page,
      query.limit,
    );
    return new PaginatedSuccessResponseObject('Suppliers retrieved successfully', result.data, {
      page: result.meta.page,
      pages: result.meta.pages,
      size: result.meta.limit,
      total: result.meta.total,
    });
  }

  @Get(':id')
  @Roles(Role.MANAGER)
  @ParamSchema(supplierIdParamSchema)
  @ApiOperation({ summary: 'Get a supplier by ID' })
  @ApiOkResponse({ type: SupplierResDto })
  async findOne(@Param('id') id: string, @Request() req: any) {
    const data = await this.suppliersService.findOne(id, req.user.organizationId);
    return new SuccessResponseObject('Supplier retrieved successfully', data);
  }

  @Post()
  @Roles(Role.MANAGER)
  @BodySchema(createSupplierSchema)
  @ApiOperation({ summary: 'Create a new supplier' })
  @ApiBody({ type: CreateSupplierDto })
  @ApiCreatedResponse({ type: SupplierResDto })
  async create(@Body() dto: CreateSupplierDto, @Request() req: any) {
    const data = await this.suppliersService.create(req.user.organizationId, dto);
    return new SuccessResponseObject('Supplier created successfully', data);
  }

  @Patch(':id')
  @Roles(Role.MANAGER)
  @ParamSchema(supplierIdParamSchema)
  @BodySchema(updateSupplierSchema)
  @ApiOperation({ summary: 'Update a supplier' })
  @ApiBody({ type: UpdateSupplierDto })
  @ApiOkResponse({ type: SupplierResDto })
  async update(@Param('id') id: string, @Body() dto: UpdateSupplierDto, @Request() req: any) {
    const data = await this.suppliersService.update(id, req.user.organizationId, dto);
    return new SuccessResponseObject('Supplier updated successfully', data);
  }

  @Delete(':id')
  @Roles(Role.OWNER)
  @ParamSchema(supplierIdParamSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deactivate a supplier' })
  @ApiOkResponse({ type: SupplierResDto })
  async remove(@Param('id') id: string, @Request() req: any) {
    await this.suppliersService.remove(id, req.user.organizationId);
    return new SuccessResponseObject('Supplier deleted successfully', null);
  }
}
