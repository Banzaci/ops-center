import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { MonitoringWorker } from './monitoring.worker.js';
import { PrismaModule } from '../../infrastructure/database/prisma.module.js';
import { MonitoringController } from './monitoring.controller.js';
import { MonitoringService } from './monitoring.service.js';
import { MonitoringRepository } from './monitoring.repository.js';
import { UrlSecurityService } from './security/url-security.service.js';
import { HttpCheckExecutor } from './executors/http-check.executor.js';
import { MONITORING_QUEUE } from './monitoring.constants.js';
import { MonitoringScheduler } from './monitoring.scheduler.js';
import { MonitoringLifecycle } from './monitoring.lifecycle.js';
import { AI_ANALYSIS_QUEUE } from '../ai/ai-analysis.constants.js';

@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({
      name: MONITORING_QUEUE,
    }),
    BullModule.registerQueue({
      name: AI_ANALYSIS_QUEUE,
    }),
  ],

  controllers: [MonitoringController],
  exports: [MonitoringService],
  providers: [
    MonitoringService,
    MonitoringRepository,
    UrlSecurityService,
    HttpCheckExecutor,
    MonitoringWorker,
    MonitoringScheduler,
    MonitoringLifecycle,
  ],
})
export class MonitoringModule {}