import { Module } from '@nestjs/common';
import { ProjectsController } from './projects.controller.js';
import { ProjectsService } from './projects.service.js';
import { ProjectsRepository } from './projects.repository.js';
import { PrismaModule } from '../../infrastructure/database/prisma.module.js';

import { MembershipsController } from './memberships/memberships.controller.js';
import { MembershipsService } from './memberships/memberships.service.js';
import { MembershipsRepository } from './memberships/dto/memberships.repository.js';

@Module({
  imports: [PrismaModule],

  controllers: [
    ProjectsController,
    MembershipsController,
  ],

  providers: [
    ProjectsService,
    ProjectsRepository,
    MembershipsService,
    MembershipsRepository,
  ],
})
export class ProjectsModule {}