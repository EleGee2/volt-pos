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
import { DownloadService } from './download.service';
import { BodySchema, QuerySchema, ParamSchema } from '@common/joi';
import { SuccessResponseObject, PaginatedSuccessResponseObject } from '@common/utils';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/roles.enum';
import {
  downloadIdParamSchema,
  listDownloadsQuerySchema,
  queueProductDownloadSchema,
  queueCustomerDownloadSchema,
} from './schema/req.schema';
import {
  QueueDownloadDto,
  ListDownloadsQueryDto,
} from './dto/req.dto';
import {
  QueueDownloadResDto,
  DownloadStatusResDto,
  DownloadListResDto,
} from './dto/res.dto';

@ApiTags('Download')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('download')
export class DownloadController {
  constructor(private readonly downloadService: DownloadService) {}

  @Post('products')
  @Roles(Role.MANAGER)
  @HttpCode(HttpStatus.ACCEPTED)
  @BodySchema(queueProductDownloadSchema)
  @ApiOperation({ summary: 'Queue a product CSV export' })
  @ApiBody({ type: QueueDownloadDto })
  @ApiCreatedResponse({ type: QueueDownloadResDto })
  async queueProductDownload(@Body() dto: QueueDownloadDto, @Request() req: any) {
    const data = await this.downloadService.queueDownload(
      req.user.organizationId,
      req.user.id,
      'product',
      dto.filters ?? {},
      dto.columns ?? [],
    );
    return new SuccessResponseObject('Product download queued successfully', data);
  }

  @Post('customers')
  @Roles(Role.MANAGER)
  @HttpCode(HttpStatus.ACCEPTED)
  @BodySchema(queueCustomerDownloadSchema)
  @ApiOperation({ summary: 'Queue a customer CSV export' })
  @ApiBody({ type: QueueDownloadDto })
  @ApiCreatedResponse({ type: QueueDownloadResDto })
  async queueCustomerDownload(@Body() dto: QueueDownloadDto, @Request() req: any) {
    const data = await this.downloadService.queueDownload(
      req.user.organizationId,
      req.user.id,
      'customer',
      dto.filters ?? {},
      dto.columns ?? [],
    );
    return new SuccessResponseObject('Customer download queued successfully', data);
  }

  @Get()
  @Roles(Role.MANAGER)
  @QuerySchema(listDownloadsQuerySchema)
  @ApiOperation({ summary: 'List download jobs' })
  @ApiOkResponse({ type: DownloadListResDto })
  async listDownloads(@Query() query: ListDownloadsQueryDto, @Request() req: any) {
    const result = await this.downloadService.listDownloads(
      req.user.organizationId,
      query.entityType,
      query.page ?? 1,
      query.limit ?? 50,
    );
    return new PaginatedSuccessResponseObject('Downloads retrieved successfully', result.data, {
      page: result.meta.page,
      pages: result.meta.pages,
      size: result.meta.limit,
      total: result.meta.total,
    });
  }

  @Get(':id/status')
  @Roles(Role.MANAGER)
  @ParamSchema(downloadIdParamSchema)
  @ApiOperation({ summary: 'Get download job status (Redis-cached)' })
  @ApiOkResponse({ type: DownloadStatusResDto })
  async getStatus(@Param('id') id: string, @Request() req: any) {
    const data = await this.downloadService.getDownload(id, req.user.organizationId);
    return new SuccessResponseObject('Download status retrieved successfully', data);
  }

  @Sse(':id/events')
  @Roles(Role.MANAGER)
  @ApiOperation({ summary: 'Stream download progress via SSE' })
  downloadEvents(@Param('id') id: string, @Request() req: any): Observable<MessageEvent> {
    return interval(1000).pipe(
      switchMap(() => this.downloadService.getFullDownload(id, req.user.organizationId)),
      takeWhile(
        (record) => record.status !== 'COMPLETED' && record.status !== 'FAILED',
        true,
      ),
      map((record) => ({
        data: {
          status: record.status,
          totalRows: record.totalRows,
          processedRows: record.processedRows,
          fileUrl: record.fileUrl,
          errorMessage: record.errorMessage,
          completedAt: record.completedAt,
        },
      }) as MessageEvent),
    );
  }
}
