import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { DashboardService } from './dashboard.service';

@Injectable()
export class UpcomingScheduleService {
  private readonly logger = new Logger(UpcomingScheduleService.name);

  constructor(private dashboardService: DashboardService) {}

  // Daily at 07:00 Asia/Dhaka
  @Cron('0 7 * * *', {
    timeZone: 'Asia/Dhaka',
  })
  async handleUpcomingCheck() {
    if (process.env.ENABLE_UPCOMING_NOTIFICATION_JOB !== 'true') {
      return;
    }

    this.logger.log('Running daily upcoming probation/contract check for Asia/Dhaka 07:00...');
    try {
      const mockAdminUser: any = { role: 'ADMIN', id: 'system-scheduler' };
      const upcoming = await this.dashboardService.getUpcoming({ days: 30 }, mockAdminUser);

      this.logger.log(
        `Upcoming in next 30 days: ${upcoming.probation.length} probation end(s), ${upcoming.contract.length} contract end(s).`,
      );

      if (process.env.ENABLE_UPCOMING_EMAIL === 'true') {
        this.logger.log('Upcoming email notifications enabled (stub). Sending notification email...');
      }
    } catch (err: any) {
      this.logger.error(`Error in upcoming check job: ${err.message}`, err.stack);
    }
  }
}
