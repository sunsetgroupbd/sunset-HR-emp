import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { SeparationsService } from './separations.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums';
import { CreateSeparationDto, UpdateSeparationDto } from './dto/separation.dto';
import { QuerySeparationDto } from './dto/query-separation.dto';

@Controller('separations')
export class SeparationsController {
  constructor(private readonly separationsService: SeparationsService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  findAll(
    @Query() query: QuerySeparationDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.separationsService.findAll(query, user);
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.HR)
  create(
    @Body() dto: CreateSeparationDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.separationsService.create(dto, user);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.separationsService.findOne(id, user);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.HR)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSeparationDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.separationsService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.HR)
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('reason') reason: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.separationsService.cancel(id, reason, user);
  }
}
