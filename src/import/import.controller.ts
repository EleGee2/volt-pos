import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  Request,
  UseGuards,
  HttpCode,
  HttpStatus,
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
import { Observable, interval } from 'rxjs';
import { switchMap, takeWhile, map } from 'rxjs/operators';
import { ImportService } from './import.service';
import { BodySchema, QuerySchema, ParamSchema } from '@common/joi';
import { SuccessResponseObject, PaginatedSuccessResponseObject } from '@common/utils';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/roles.enum';
import {
  importJobIdParamSchema,
  importProductSchema,
  listImportJobsQuerySchema,
  importJobErrorsQuerySchema,
} from './schema/req.schema';
import {
  ImportProductDto,
  ListImportJobsQueryDto,
  ImportJobErrorsQueryDto,
} from './dto/req.dto';
import {
  ImportJobResDto,
  ImportJobsListResDto,
  ImportJobErrorsListResDto,
} from './dto/res.dto';

@ApiTags('Import')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('import')
export class ImportController {
  constructor(private readonly importService: ImportService) {}

  @Post('products')
  @Roles(Role.MANAGER)
  @HttpCode(HttpStatus.ACCEPTED)
  @BodySchema(importProductSchema)
  @ApiOperation({ summary: 'Queue a CSV product import job' })
  @ApiBody({ type: ImportProductDto })
  @ApiCreatedResponse({ type: ImportJobResDto })
  async queueProductImport(@Body() dto: ImportProductDto, @Request() req: any) {
    const data = await this.importService.queueImport(
      req.user.organizationId,
      req.user.sub,
      'product',
      dto.fileUrl,
      dto.quantityMode ?? 'set',
    );
    return new SuccessResponseObject('Import job queued successfully', data);
  }

  @Get()
  @Roles(Role.MANAGER)
  @QuerySchema(listImportJobsQuerySchema)
  @ApiOperation({ summary: 'List import jobs' })
  @ApiOkResponse({ type: ImportJobsListResDto })
  async listJobs(@Query() query: ListImportJobsQueryDto, @Request() req: any) {
    const result = await this.importService.listJobs(
      req.user.organizationId,
      query.entityType,
      query.page ?? 1,
      query.limit ?? 50,
    );
    return new PaginatedSuccessResponseObject('Import jobs retrieved successfully', result.data, {
      page: result.meta.page,
      pages: result.meta.pages,
      size: result.meta.limit,
      total: result.meta.total,
    });
  }

  @Get(':jobId/status')
  @Roles(Role.MANAGER)
  @ParamSchema(importJobIdParamSchema)
  @ApiOperation({ summary: 'Get import job status' })
  @ApiOkResponse({ type: ImportJobResDto })
  async getStatus(@Param('jobId') jobId: string, @Request() req: any) {
    const data = await this.importService.getJob(jobId, req.user.organizationId);
    return new SuccessResponseObject('Import job retrieved successfully', data);
  }

  @Get(':jobId/errors')
  @Roles(Role.MANAGER)
  @ParamSchema(importJobIdParamSchema)
  @QuerySchema(importJobErrorsQuerySchema)
  @ApiOperation({ summary: 'List import job errors' })
  @ApiOkResponse({ type: ImportJobErrorsListResDto })
  async getErrors(
    @Param('jobId') jobId: string,
    @Query() query: ImportJobErrorsQueryDto,
    @Request() req: any,
  ) {
    const result = await this.importService.getJobErrors(
      jobId,
      req.user.organizationId,
      query.page ?? 1,
      query.limit ?? 50,
    );
    return new PaginatedSuccessResponseObject('Import job errors retrieved successfully', result.data, {
      page: result.meta.page,
      pages: result.meta.pages,
      size: result.meta.limit,
      total: result.meta.total,
    });
  }

  @Sse(':jobId/events')
  @Roles(Role.MANAGER)
  @ApiOperation({ summary: 'Stream import job progress via SSE' })
  importEvents(@Param('jobId') jobId: string, @Request() req: any): Observable<MessageEvent> {
    return interval(1000).pipe(
      switchMap(() => this.importService.getJob(jobId, req.user.organizationId)),
      takeWhile(
        (job) => job.status !== 'COMPLETED' && job.status !== 'FAILED',
        true,
      ),
      map((job) => ({
        data: {
          status: job.status,
          totalRows: job.totalRows,
          processedRows: job.processedRows,
          createdCount: job.createdCount,
          updatedCount: job.updatedCount,
          skippedCount: job.skippedCount,
          errorCount: job.errorCount,
          completedAt: job.completedAt,
        },
      }) as MessageEvent),
    );
  }
}
