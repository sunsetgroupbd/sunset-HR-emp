import { Controller, Get, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { ExportsService } from './exports.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums';
import { QueryEmployeeDto } from '../employees/dto/query-employee.dto';
import { QuerySeparationDto } from '../separations/dto/query-separation.dto';

@Controller('exports')
export class ExportsController {
  constructor(private readonly exportsService: ExportsService) {}

  @Get('employees')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  exportEmployees(
    @Query() query: QueryEmployeeDto,
    @CurrentUser() user: CurrentUserPayload,
    @Res() res: Response,
  ) {
    return this.exportsService.exportEmployees(query, user, res);
  }

  @Get('separations')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  exportSeparations(
    @Query() query: QuerySeparationDto,
    @CurrentUser() user: CurrentUserPayload,
    @Res() res: Response,
  ) {
    return this.exportsService.exportSeparations(query, user, res);
  }

  @Get('headcount-by-month')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER)
  exportHeadcountByMonth(
    @Query('year') year: string,
    @CurrentUser() user: CurrentUserPayload,
    @Res() res: Response,
  ) {
    return this.exportsService.exportHeadcountByMonth(year ? parseInt(year, 10) : undefined, user, res);
  }
}
