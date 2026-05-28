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
  NotFoundException,
  Sse,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiBody,
  ApiOkResponse,
  ApiCreatedResponse,
} from '@nestjs/swagger';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Observable, interval } from 'rxjs';
import { switchMap, takeWhile, map } from 'rxjs/operators';
import { ProductsService } from './products.service';
import { BodySchema, QuerySchema, ParamSchema } from '@common/joi';
import { SuccessResponseObject, PaginatedSuccessResponseObject } from '@common/utils';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/roles.enum';
import {
  productIdParamSchema,
  bundleComponentParamSchema,
  jobIdParamSchema,
  listProductsQuerySchema,
  createProductSchema,
  updateProductSchema,
  addBundleComponentSchema,
  importProductSchema,
} from './schema/req.schema';
import {
  CreateProductDto,
  UpdateProductDto,
  ListProductsQueryDto,
  AddBundleComponentDto,
  ImportProductDto,
} from './dto/req.dto';
import {
  ProductResDto,
  ProductsListResDto,
  ImportJobResDto,
} from './dto/res.dto';

@ApiTags('Products')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('products')
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
    @InjectQueue('product-import') private importQueue: Queue,
  ) {}

  @Get()
  @Roles(Role.CASHIER)
  @QuerySchema(listProductsQuerySchema)
  @ApiOperation({ summary: 'List all products' })
  @ApiOkResponse({ type: ProductsListResDto })
  async findAll(@Query() query: ListProductsQueryDto, @Request() req: any) {
    const result = await this.productsService.findAll(
      req.user.organizationId,
      query.search,
      query.categoryId,
      query.parentOnly,
      query.brandId,
      query.supplierId,
      query.page,
      query.limit,
    );
    return new PaginatedSuccessResponseObject('Products retrieved successfully', result.data, {
      page: result.meta.page,
      pages: result.meta.pages,
      size: result.meta.limit,
      total: result.meta.total,
    });
  }

  @Get(':id')
  @Roles(Role.CASHIER)
  @ParamSchema(productIdParamSchema)
  @ApiOperation({ summary: 'Get a product by ID' })
  @ApiOkResponse({ type: ProductResDto })
  async findOne(@Param('id') id: string, @Request() req: any) {
    const data = await this.productsService.findOne(id, req.user.organizationId);
    return new SuccessResponseObject('Product retrieved successfully', data);
  }

  @Post()
  @Roles(Role.MANAGER)
  @BodySchema(createProductSchema)
  @ApiOperation({ summary: 'Create a new product' })
  @ApiBody({ type: CreateProductDto })
  @ApiCreatedResponse({ type: ProductResDto })
  async create(@Body() dto: CreateProductDto, @Request() req: any) {
    const data = await this.productsService.create(req.user.organizationId, dto);
    return new SuccessResponseObject('Product created successfully', data);
  }

  @Patch(':id')
  @Roles(Role.MANAGER)
  @ParamSchema(productIdParamSchema)
  @BodySchema(updateProductSchema)
  @ApiOperation({ summary: 'Update a product' })
  @ApiBody({ type: UpdateProductDto })
  @ApiOkResponse({ type: ProductResDto })
  async update(@Param('id') id: string, @Body() dto: UpdateProductDto, @Request() req: any) {
    const data = await this.productsService.update(
      id,
      req.user.organizationId,
      req.user.sub,
      dto,
    );
    return new SuccessResponseObject('Product updated successfully', data);
  }

  @Delete(':id')
  @Roles(Role.MANAGER)
  @ParamSchema(productIdParamSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft-delete a product' })
  @ApiOkResponse({ type: ProductResDto })
  async remove(@Param('id') id: string, @Request() req: any) {
    await this.productsService.softDelete(id, req.user.organizationId);
    return new SuccessResponseObject('Product deleted successfully', null);
  }

  @Get(':id/variants')
  @Roles(Role.CASHIER)
  @ParamSchema(productIdParamSchema)
  @ApiOperation({ summary: 'List variants of a product' })
  @ApiOkResponse({ type: ProductsListResDto })
  async findVariants(@Param('id') id: string, @Request() req: any) {
    const data = await this.productsService.findVariants(id, req.user.organizationId);
    return new SuccessResponseObject('Variants retrieved successfully', data);
  }

  @Get(':id/bundle-components')
  @Roles(Role.CASHIER)
  @ParamSchema(productIdParamSchema)
  @ApiOperation({ summary: 'List bundle components of a product' })
  @ApiOkResponse({ type: ProductsListResDto })
  async findBundleComponents(@Param('id') id: string, @Request() req: any) {
    const data = await this.productsService.findBundleComponents(id, req.user.organizationId);
    return new SuccessResponseObject('Bundle components retrieved successfully', data);
  }

  @Post(':id/bundle-components')
  @Roles(Role.MANAGER)
  @ParamSchema(productIdParamSchema)
  @BodySchema(addBundleComponentSchema)
  @ApiOperation({ summary: 'Add a component to a bundle product' })
  @ApiBody({ type: AddBundleComponentDto })
  @ApiCreatedResponse({ type: ProductResDto })
  async addBundleComponent(
    @Param('id') id: string,
    @Body() dto: AddBundleComponentDto,
    @Request() req: any,
  ) {
    const data = await this.productsService.addBundleComponent(
      id,
      req.user.organizationId,
      dto,
    );
    return new SuccessResponseObject('Bundle component added successfully', data);
  }

  @Delete(':id/bundle-components/:componentId')
  @Roles(Role.MANAGER)
  @ParamSchema(bundleComponentParamSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a component from a bundle product' })
  @ApiOkResponse({ type: ProductResDto })
  async removeBundleComponent(
    @Param('id') id: string,
    @Param('componentId') componentId: string,
    @Request() req: any,
  ) {
    await this.productsService.removeBundleComponent(id, req.user.organizationId, componentId);
    return new SuccessResponseObject('Bundle component removed successfully', null);
  }

  // ─── CSV Import ───────────────────────────────────────────────────────────

  @Post('import')
  @Roles(Role.MANAGER)
  @BodySchema(importProductSchema)
  @ApiOperation({ summary: 'Queue a CSV product import job' })
  @ApiBody({ type: ImportProductDto })
  @ApiCreatedResponse({ type: ImportJobResDto })
  async queueImport(@Body() dto: ImportProductDto, @Request() req: any) {
    const data = await this.productsService.queueImport(
      req.user.organizationId,
      req.user.sub,
      dto.fileUrl,
    );
    return new SuccessResponseObject('Import job queued successfully', data);
  }

  @Sse('import/:jobId/events')
  @Roles(Role.MANAGER)
  @ApiOperation({ summary: 'Stream import job progress via SSE' })
  importEvents(@Param('jobId') jobId: string): Observable<MessageEvent> {
    return interval(500).pipe(
      switchMap(async () => {
        const job = await this.importQueue.getJob(jobId);
        if (!job) throw new NotFoundException(`Import job ${jobId} not found`);
        const state = await job.getState();
        const progress = job.progress;
        if (state === 'completed') {
          return { state, result: job.returnvalue };
        }
        if (state === 'failed') {
          return { state, error: job.failedReason };
        }
        return { state, ...(typeof progress === 'object' ? progress : { progress }) };
      }),
      takeWhile(
        (payload) => payload.state !== 'completed' && payload.state !== 'failed',
        true,
      ),
      map((payload) => ({ data: payload }) as MessageEvent),
    );
  }

  @Get('import/:jobId/status')
  @Roles(Role.MANAGER)
  @ParamSchema(jobIdParamSchema)
  @ApiOperation({ summary: 'Get import job status' })
  @ApiOkResponse({ type: ImportJobResDto })
  async importStatus(@Param('jobId') jobId: string) {
    const job = await this.importQueue.getJob(jobId);
    if (!job) throw new NotFoundException(`Import job ${jobId} not found`);
    const state = await job.getState();
    return new SuccessResponseObject('Import job status retrieved', {
      state,
      progress: job.progress,
      ...(state === 'completed' ? { result: job.returnvalue } : {}),
      ...(state === 'failed' ? { error: job.failedReason } : {}),
    });
  }
}
