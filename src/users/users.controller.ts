import {
  Controller,
  Get,
  Param,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiOkResponse,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import { QuerySchema, ParamSchema } from '@common/joi';
import { PaginatedSuccessResponseObject } from '@common/utils';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/roles.enum';
import { userIdParamSchema, listUserLocationsQuerySchema } from './schema/req.schema';
import { ListUserLocationsQueryDto } from './dto/req.dto';
import { UserLocationsListResDto } from './dto/res.dto';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id/locations')
  @Roles(Role.CASHIER)
  @ParamSchema(userIdParamSchema)
  @QuerySchema(listUserLocationsQuerySchema)
  @ApiOperation({ summary: 'List locations assigned to a user' })
  @ApiOkResponse({ type: UserLocationsListResDto })
  async getUserLocations(
    @Param('id') id: string,
    @Query() query: ListUserLocationsQueryDto,
    @Request() req: any,
  ) {
    const result = await this.usersService.findLocations(
      id,
      req.user.id,
      req.user.role,
      req.user.organizationId,
      query.page ?? 1,
      query.limit ?? 50,
    );
    return new PaginatedSuccessResponseObject('User locations retrieved successfully', result.data, {
      page: result.meta.page,
      pages: result.meta.pages,
      size: result.meta.limit,
      total: result.meta.total,
    });
  }
}
