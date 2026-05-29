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
import { LocationsService } from './locations.service';
import { BodySchema, QuerySchema, ParamSchema } from '@common/joi';
import { SuccessResponseObject, PaginatedSuccessResponseObject } from '@common/utils';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/roles.enum';
import {
  locationIdParamSchema,
  locationUserIdParamSchema,
  listLocationUsersQuerySchema,
  assignUserSchema,
  createLocationSchema,
  updateLocationSchema,
} from './schema/req.schema';
import {
  CreateLocationDto,
  UpdateLocationDto,
  AssignUserDto,
  ListLocationUsersQueryDto,
} from './dto/req.dto';
import {
  LocationResDto,
  LocationsListResDto,
  LocationUsersListResDto,
} from './dto/res.dto';

@ApiTags('Locations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('locations')
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  @Get()
  @Roles(Role.CASHIER)
  @ApiOperation({ summary: 'List all active locations' })
  @ApiOkResponse({ type: LocationsListResDto })
  async findAll(@Request() req: any) {
    const data = await this.locationsService.findAll(req.user.organizationId);
    return new SuccessResponseObject('Locations retrieved successfully', data);
  }

  @Get(':id')
  @Roles(Role.CASHIER)
  @ParamSchema(locationIdParamSchema)
  @ApiOperation({ summary: 'Get a location by ID' })
  @ApiOkResponse({ type: LocationResDto })
  async findOne(@Param('id') id: string, @Request() req: any) {
    const data = await this.locationsService.findOne(id, req.user.organizationId);
    return new SuccessResponseObject('Location retrieved successfully', data);
  }

  @Post()
  @Roles(Role.MANAGER)
  @BodySchema(createLocationSchema)
  @ApiOperation({ summary: 'Create a new location' })
  @ApiBody({ type: CreateLocationDto })
  @ApiCreatedResponse({ type: LocationResDto })
  async create(@Body() dto: CreateLocationDto, @Request() req: any) {
    const data = await this.locationsService.create(req.user.organizationId, dto);
    return new SuccessResponseObject('Location created successfully', data);
  }

  @Patch(':id')
  @Roles(Role.MANAGER)
  @ParamSchema(locationIdParamSchema)
  @BodySchema(updateLocationSchema)
  @ApiOperation({ summary: 'Update a location' })
  @ApiBody({ type: UpdateLocationDto })
  @ApiOkResponse({ type: LocationResDto })
  async update(@Param('id') id: string, @Body() dto: UpdateLocationDto, @Request() req: any) {
    const data = await this.locationsService.update(id, req.user.organizationId, dto);
    return new SuccessResponseObject('Location updated successfully', data);
  }

  @Delete(':id')
  @Roles(Role.OWNER)
  @ParamSchema(locationIdParamSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deactivate a location' })
  @ApiOkResponse({ type: LocationResDto })
  async remove(@Param('id') id: string, @Request() req: any) {
    const data = await this.locationsService.remove(id, req.user.organizationId);
    return new SuccessResponseObject('Location deactivated successfully', data);
  }

  // ─── User Assignment ──────────────────────────────────────────────────────

  @Get(':id/users')
  @Roles(Role.CASHIER)
  @ParamSchema(locationIdParamSchema)
  @QuerySchema(listLocationUsersQuerySchema)
  @ApiOperation({ summary: 'List users assigned to a location' })
  @ApiOkResponse({ type: LocationUsersListResDto })
  async getLocationUsers(
    @Param('id') id: string,
    @Query() query: ListLocationUsersQueryDto,
    @Request() req: any,
  ) {
    const result = await this.locationsService.getLocationUsers(
      id,
      req.user.organizationId,
      query.page ?? 1,
      query.limit ?? 50,
    );
    return new PaginatedSuccessResponseObject('Location users retrieved successfully', result.data, {
      page: result.meta.page,
      pages: result.meta.pages,
      size: result.meta.limit,
      total: result.meta.total,
    });
  }

  @Post(':id/users')
  @Roles(Role.MANAGER)
  @ParamSchema(locationIdParamSchema)
  @BodySchema(assignUserSchema)
  @ApiOperation({ summary: 'Assign a user to a location' })
  @ApiBody({ type: AssignUserDto })
  @ApiCreatedResponse({ type: LocationResDto })
  async assignUser(@Param('id') id: string, @Body() dto: AssignUserDto, @Request() req: any) {
    const data = await this.locationsService.assignUser(
      id,
      req.user.organizationId,
      req.user.id,
      req.user.role,
      dto.userId,
      dto.role,
    );
    return new SuccessResponseObject('User assigned to location successfully', data);
  }

  @Delete(':id/users/:userId')
  @Roles(Role.MANAGER)
  @ParamSchema(locationUserIdParamSchema)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a user from a location' })
  @ApiOkResponse({ type: LocationResDto })
  async unassignUser(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Request() req: any,
  ) {
    const data = await this.locationsService.unassignUser(
      id,
      req.user.organizationId,
      req.user.id,
      req.user.role,
      userId,
    );
    return new SuccessResponseObject('User unassigned from location successfully', data);
  }
}
