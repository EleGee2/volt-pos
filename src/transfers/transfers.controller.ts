import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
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
import { TransfersService } from './transfers.service';
import { BodySchema, QuerySchema, ParamSchema } from '@common/joi';
import { SuccessResponseObject, PaginatedSuccessResponseObject } from '@common/utils';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/roles.enum';
import {
  transferIdParamSchema,
  listTransfersQuerySchema,
  createTransferSchema,
  updateTransferSchema,
  receiveTransferSchema,
} from './schema/req.schema';
import {
  CreateTransferDto,
  UpdateTransferDto,
  ReceiveTransferDto,
  ListTransfersQueryDto,
} from './dto/req.dto';
import { TransferResDto, TransfersListResDto } from './dto/res.dto';

@ApiTags('Transfers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('transfers')
export class TransfersController {
  constructor(private readonly transfersService: TransfersService) {}

  @Post()
  @Roles(Role.MANAGER)
  @BodySchema(createTransferSchema)
  @ApiOperation({ summary: 'Create a new DRAFT stock transfer' })
  @ApiBody({ type: CreateTransferDto })
  @ApiCreatedResponse({ type: TransferResDto })
  async create(@Body() dto: CreateTransferDto, @Request() req: any) {
    const data = await this.transfersService.createTransfer(
      req.user.organizationId,
      req.user.id,
      req.user.role,
      dto,
    );
    return new SuccessResponseObject('Transfer created successfully', data);
  }

  @Get()
  @Roles(Role.MANAGER)
  @QuerySchema(listTransfersQuerySchema)
  @ApiOperation({ summary: 'List stock transfers' })
  @ApiOkResponse({ type: TransfersListResDto })
  async list(@Query() query: ListTransfersQueryDto, @Request() req: any) {
    const result = await this.transfersService.listTransfers(
      req.user.organizationId,
      {
        status: query.status,
        sourceLocationId: query.sourceLocationId,
        destLocationId: query.destLocationId,
      },
      query.page ?? 1,
      query.limit ?? 50,
    );
    return new PaginatedSuccessResponseObject('Transfers retrieved successfully', result.data, {
      page: result.meta.page,
      pages: result.meta.pages,
      size: result.meta.limit,
      total: result.meta.total,
    });
  }

  @Get(':id')
  @Roles(Role.MANAGER)
  @ParamSchema(transferIdParamSchema)
  @ApiOperation({ summary: 'Get a transfer by ID' })
  @ApiOkResponse({ type: TransferResDto })
  async getOne(@Param('id') id: string, @Request() req: any) {
    const data = await this.transfersService.getTransfer(id, req.user.organizationId);
    return new SuccessResponseObject('Transfer retrieved successfully', data);
  }

  @Patch(':id')
  @Roles(Role.MANAGER)
  @ParamSchema(transferIdParamSchema)
  @BodySchema(updateTransferSchema)
  @ApiOperation({ summary: 'Update a DRAFT transfer (notes / items)' })
  @ApiBody({ type: UpdateTransferDto })
  @ApiOkResponse({ type: TransferResDto })
  async update(@Param('id') id: string, @Body() dto: UpdateTransferDto, @Request() req: any) {
    const data = await this.transfersService.updateTransfer(
      id,
      req.user.organizationId,
      req.user.id,
      req.user.role,
      dto,
    );
    return new SuccessResponseObject('Transfer updated successfully', data);
  }

  @Post(':id/dispatch')
  @Roles(Role.MANAGER)
  @ParamSchema(transferIdParamSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Dispatch a DRAFT transfer (deducts source inventory)' })
  @ApiOkResponse({ type: TransferResDto })
  async dispatch(@Param('id') id: string, @Request() req: any) {
    const data = await this.transfersService.dispatchTransfer(
      id,
      req.user.organizationId,
      req.user.id,
      req.user.role,
    );
    return new SuccessResponseObject('Transfer dispatched successfully', data);
  }

  @Post(':id/receive')
  @Roles(Role.MANAGER)
  @ParamSchema(transferIdParamSchema)
  @BodySchema(receiveTransferSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Receive an IN_TRANSIT transfer (adds to destination inventory)' })
  @ApiBody({ type: ReceiveTransferDto })
  @ApiOkResponse({ type: TransferResDto })
  async receive(
    @Param('id') id: string,
    @Body() dto: ReceiveTransferDto,
    @Request() req: any,
  ) {
    const data = await this.transfersService.receiveTransfer(
      id,
      req.user.organizationId,
      req.user.id,
      req.user.role,
      dto,
    );
    return new SuccessResponseObject('Transfer received successfully', data);
  }

  @Delete(':id')
  @Roles(Role.MANAGER)
  @ParamSchema(transferIdParamSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a DRAFT transfer' })
  @ApiOkResponse({ type: TransferResDto })
  async cancel(@Param('id') id: string, @Request() req: any) {
    const data = await this.transfersService.cancelTransfer(
      id,
      req.user.organizationId,
      req.user.id,
      req.user.role,
    );
    return new SuccessResponseObject('Transfer cancelled successfully', data);
  }
}
