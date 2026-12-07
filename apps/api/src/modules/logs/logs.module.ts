import { Module } from '@nestjs/common';

import { PrismaModule } from '../../infrastructure/database/prisma.module.js';
import { LogsController } from './logs.controller.js';
import { LogsService } from './logs.service.js';
import { LogsRepository } from './logs.repository.js';
import { LokiClient } from './loki.client.js';

@Module({
  imports: [PrismaModule],
  controllers: [LogsController],
  providers: [
    LogsService,
    LogsRepository,
    LokiClient,
  ],
  exports: [LogsService],
})
export class LogsModule {}