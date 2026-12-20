import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';

import { PrismaModule } from '../../infrastructure/database/prisma.module.js';
import { AI_ANALYSIS_QUEUE } from '../ai/ai-analysis.constants.js';
import { OutboxScheduler } from './outbox.scheduler.js';
import { OutboxService } from './outbox.service.js';
import { OutboxRepository } from './outbox.repository.js';

@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({
      name: AI_ANALYSIS_QUEUE,
    }),
  ],
  providers: [
    OutboxService,
    OutboxRepository,
    OutboxScheduler
  ],
})
export class OutboxModule {}