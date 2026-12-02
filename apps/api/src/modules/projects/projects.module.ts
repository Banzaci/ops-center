import { Module } from '@nestjs/common';
import { ProjectsController } from './projects.controller.js';
import { ProjectsService } from './projects.service.js';
import { ProjectsRepository } from './projects.repository.js';
import { PrismaModule } from '../../infrastructure/database/prisma.module.js';

@Module({
  // Explicitly declare the database dependency.
  imports: [PrismaModule],

  controllers: [ProjectsController],

  // Make project operations available through dependency injection.
  providers: [ProjectsService, ProjectsRepository],
})
export class ProjectsModule {}