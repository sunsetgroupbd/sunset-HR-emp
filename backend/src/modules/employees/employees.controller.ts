import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { EmployeesService } from './employees.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums';
import { CreateEmployeeDto, UpdateEmployeeDto } from './dto/employee.dto';
import { QueryEmployeeDto } from './dto/query-employee.dto';
import { SalaryChangeDto } from './dto/salary-change.dto';

@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  findAll(
    @Query() query: QueryEmployeeDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.employeesService.findAll(query, user);
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.HR)
  create(
    @Body() dto: CreateEmployeeDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.employeesService.create(dto, user);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.employeesService.findOne(id, user);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.HR)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEmployeeDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.employeesService.update(id, dto, user);
  }

  @Get(':id/salary-history')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  getSalaryHistory(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.employeesService.getSalaryHistory(id, user);
  }

  @Post(':id/salary-changes')
  @Roles(UserRole.ADMIN, UserRole.HR)
  addSalaryChange(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SalaryChangeDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.employeesService.addSalaryChange(id, dto, user);
  }

  @Get(':id/audit')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  getEmployeeAudit(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.employeesService.getEmployeeAudit(id, user);
  }
}
