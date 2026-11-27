import { Module } from '@nestjs/common';
import { EmployeesService } from './employees.service';
import { EmployeesController } from './employees.controller';
import { EmployeeCodeService } from './employee-code.service';

@Module({
  controllers: [EmployeesController],
  providers: [EmployeesService, EmployeeCodeService],
  exports: [EmployeesService, EmployeeCodeService],
})
export class EmployeesModule {}
