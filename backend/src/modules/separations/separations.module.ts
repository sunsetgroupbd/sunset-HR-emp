import { Module } from '@nestjs/common';
import { SeparationsService } from './separations.service';
import { SeparationsController } from './separations.controller';

@Module({
  controllers: [SeparationsController],
  providers: [SeparationsService],
  exports: [SeparationsService],
})
export class SeparationsModule {}
