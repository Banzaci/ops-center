import { Module } from '@nestjs/common';
import { RecoveryExecutionService } from './recovery-execution.service.js';
import { MonitoringModule } from '../monitoring/monitoring.module.js';
import { PrismaModule } from '../../infrastructure/database/prisma.module.js';
import { IncidentsController } from './incidents.controller.js';
import { IncidentsService } from './incidents.service.js';
import { IncidentsRepository } from './incidents.repository.js';

@Module({
  imports: [PrismaModule, MonitoringModule],
  controllers: [IncidentsController],
  providers: [
    IncidentsService,
    IncidentsRepository,
    RecoveryExecutionService,
  ],
  exports: [IncidentsService],
})
export class IncidentsModule {}