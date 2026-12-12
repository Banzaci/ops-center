import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';

import { IncidentsService } from './incidents.service.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

@Controller('projects/:projectId/incidents')
@Roles(UserRole.ADMIN, UserRole.OWNER, UserRole.WORKER)
export class IncidentsController {
  constructor(
    private readonly incidents: IncidentsService,
  ) {}

  // Return incident history for the requested project.
  @Get()
  findByProject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
  ) {
    return this.incidents.findByProject(user, projectId);
  }
  @Get(':incidentId/analysis')
  @Roles(UserRole.ADMIN, UserRole.OWNER, UserRole.WORKER)
  findIncidentAnalysis(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
  ) {
    return this.incidents.findIncidentAnalysis(
      user,
      projectId,
      incidentId,
    );
  }
}