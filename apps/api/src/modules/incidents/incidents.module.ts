import { Module } from '@nestjs/common';

import { PrismaModule } from '../../infrastructure/database/prisma.module.js';
import { IncidentsController } from './incidents.controller.js';
import { IncidentsService } from './incidents.service.js';
import { IncidentsRepository } from './incidents.repository.js';

@Module({
  imports: [PrismaModule],
  controllers: [IncidentsController],
  providers: [
    IncidentsService,
    IncidentsRepository,
  ],
  exports: [IncidentsService],
})
export class IncidentsModule {}