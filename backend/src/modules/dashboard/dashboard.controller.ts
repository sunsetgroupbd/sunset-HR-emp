import { Controller, Get, Query } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { DashboardQueryDto, UpcomingQueryDto } from './dto/dashboard-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  getSummary(
    @Query() query: DashboardQueryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.dashboardService.getSummary(query, user);
  }

  @Get('monthly')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  getMonthly(
    @Query() query: DashboardQueryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.dashboardService.getMonthly(query, user);
  }

  @Get('by-department')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  getByDepartment(
    @Query() query: DashboardQueryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.dashboardService.getByDepartment(query, user);
  }

  @Get('by-reason')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  getByReason(
    @Query() query: DashboardQueryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.dashboardService.getByReason(query, user);
  }

  @Get('by-designation')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  getByDesignation(
    @Query() query: DashboardQueryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.dashboardService.getByDesignation(query, user);
  }

  @Get('by-tenure')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  getByTenure(
    @Query() query: DashboardQueryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.dashboardService.getByTenure(query, user);
  }

  @Get('upcoming')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  getUpcoming(
    @Query() query: UpcomingQueryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.dashboardService.getUpcoming(query, user);
  }
}
