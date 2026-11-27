import { Module } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';
import { UpcomingScheduleService } from './upcoming-schedule.service';

@Module({
  controllers: [DashboardController],
  providers: [DashboardService, UpcomingScheduleService],
  exports: [DashboardService],
})
export class DashboardModule {}
