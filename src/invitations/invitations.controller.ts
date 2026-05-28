import {
  Controller,
  Get,
  Post,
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
import { InvitationsService } from './invitations.service';
import { BodySchema, QuerySchema, ParamSchema } from '@common/joi';
import { SuccessResponseObject, PaginatedSuccessResponseObject } from '@common/utils';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/roles.enum';
import {
  invitationIdParamSchema,
  listInvitationsQuerySchema,
  createInvitationSchema,
} from './schema/req.schema';
import { CreateInvitationDto, ListInvitationsQueryDto } from './dto/req.dto';
import { InvitationResDto, InvitationsListResDto } from './dto/res.dto';

@ApiTags('Invitations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('invitations')
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Post()
  @Roles(Role.MANAGER)
  @BodySchema(createInvitationSchema)
  @ApiOperation({ summary: 'Send an invitation to a new user' })
  @ApiBody({ type: CreateInvitationDto })
  @ApiCreatedResponse({ type: InvitationResDto })
  async create(@Body() dto: CreateInvitationDto, @Request() req: any) {
    const data = await this.invitationsService.create(
      req.user.organizationId,
      req.user.id,
      req.user.role,
      dto,
    );
    return new SuccessResponseObject('Invitation sent successfully', data);
  }

  @Get()
  @Roles(Role.MANAGER)
  @QuerySchema(listInvitationsQuerySchema)
  @ApiOperation({ summary: 'List all invitations for the organization' })
  @ApiOkResponse({ type: InvitationsListResDto })
  async findAll(@Query() query: ListInvitationsQueryDto, @Request() req: any) {
    const result = await this.invitationsService.findAll(
      req.user.organizationId,
      query.page ?? 1,
      query.limit ?? 50,
    );
    return new PaginatedSuccessResponseObject('Invitations retrieved successfully', result.data, {
      page: result.meta.page,
      pages: result.meta.pages,
      size: result.meta.limit,
      total: result.meta.total,
    });
  }

  @Post(':id/resend')
  @Roles(Role.MANAGER)
  @ParamSchema(invitationIdParamSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resend an invitation' })
  @ApiOkResponse({ type: InvitationResDto })
  async resend(@Param('id') id: string, @Request() req: any) {
    const data = await this.invitationsService.resend(id, req.user.organizationId);
    return new SuccessResponseObject('Invitation resent successfully', data);
  }

  @Delete(':id')
  @Roles(Role.OWNER)
  @ParamSchema(invitationIdParamSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a pending invitation' })
  @ApiOkResponse({ type: InvitationResDto })
  async cancel(@Param('id') id: string, @Request() req: any) {
    const data = await this.invitationsService.cancel(id, req.user.organizationId);
    return new SuccessResponseObject('Invitation cancelled successfully', data);
  }
}
