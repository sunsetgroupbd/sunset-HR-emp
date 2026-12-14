import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { LookupsService } from './lookups.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums';
import { CreateDepartmentDto, UpdateDepartmentDto } from './dto/department.dto';
import { CreateDesignationDto, UpdateDesignationDto } from './dto/designation.dto';
import { CreateReasonCategoryDto, UpdateReasonCategoryDto } from './dto/reason-category.dto';

@Controller()
export class LookupsController {
  constructor(private readonly lookupsService: LookupsService) {}

  // ===== DEPARTMENTS =====
  @Get('departments')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  getDepartments() {
    return this.lookupsService.getDepartments();
  }

  @Post('departments')
  @Roles(UserRole.ADMIN)
  createDepartment(
    @Body() dto: CreateDepartmentDto,
    @CurrentUser('id') userId?: string,
  ) {
    return this.lookupsService.createDepartment(dto, userId);
  }

  @Patch('departments/:id')
  @Roles(UserRole.ADMIN)
  updateDepartment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDepartmentDto,
    @CurrentUser('id') userId?: string,
  ) {
    return this.lookupsService.updateDepartment(id, dto, userId);
  }

  @Delete('departments/:id')
  @Roles(UserRole.ADMIN)
  deleteDepartment(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId?: string,
  ) {
    return this.lookupsService.deleteDepartment(id, userId);
  }

  // ===== DESIGNATIONS =====
  @Get('designations')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  getDesignations() {
    return this.lookupsService.getDesignations();
  }

  @Post('designations')
  @Roles(UserRole.ADMIN)
  createDesignation(
    @Body() dto: CreateDesignationDto,
    @CurrentUser('id') userId?: string,
  ) {
    return this.lookupsService.createDesignation(dto, userId);
  }

  @Patch('designations/:id')
  @Roles(UserRole.ADMIN)
  updateDesignation(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDesignationDto,
    @CurrentUser('id') userId?: string,
  ) {
    return this.lookupsService.updateDesignation(id, dto, userId);
  }

  @Delete('designations/:id')
  @Roles(UserRole.ADMIN)
  deleteDesignation(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId?: string,
  ) {
    return this.lookupsService.deleteDesignation(id, userId);
  }

  // ===== REASON CATEGORIES =====
  @Get('reason-categories')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  getReasonCategories() {
    return this.lookupsService.getReasonCategories();
  }

  @Post('reason-categories')
  @Roles(UserRole.ADMIN)
  createReasonCategory(
    @Body() dto: CreateReasonCategoryDto,
    @CurrentUser('id') userId?: string,
  ) {
    return this.lookupsService.createReasonCategory(dto, userId);
  }

  @Patch('reason-categories/:id')
  @Roles(UserRole.ADMIN)
  updateReasonCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateReasonCategoryDto,
    @CurrentUser('id') userId?: string,
  ) {
    return this.lookupsService.updateReasonCategory(id, dto, userId);
  }

  @Delete('reason-categories/:id')
  @Roles(UserRole.ADMIN)
  deleteReasonCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId?: string,
  ) {
    return this.lookupsService.deleteReasonCategory(id, userId);
  }
}
