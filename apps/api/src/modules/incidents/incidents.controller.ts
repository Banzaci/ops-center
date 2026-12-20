import {
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';

import { IncidentsService } from './incidents.service.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../auth/decorators/current-user.decorator.js';
import { RecoveryExecutionService } from './recovery-execution.service.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

@Controller('projects/:projectId/incidents')
@Roles(UserRole.ADMIN, UserRole.OWNER, UserRole.WORKER)
export class IncidentsController {
  constructor(
    private readonly incidents: IncidentsService,
    private readonly recovery: RecoveryExecutionService,
  ) {}

  // Return incident history for the requested project
  // TODO ASK förkara alla dessa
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
  @Post(':incidentId/recovery/approve')
  @HttpCode(200)
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  approveRecovery(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
  ) {
    return this.incidents.decideRecoveryAction(
      user,
      projectId,
      incidentId,
      'APPROVED',
    );
  }

  @Post(':incidentId/recovery/reject')
  @HttpCode(200)
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  rejectRecovery(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
  ) {
    return this.incidents.decideRecoveryAction(
      user,
      projectId,
      incidentId,
      'REJECTED',
    );
  }

  @Post(':incidentId/recovery/execute')
  @HttpCode(200)
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  executeRecovery(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
  ) {
    return this.recovery.execute(
      user,
      projectId,
      incidentId,
    );
  }
  @Get(':incidentId/recovery')
  @Roles(UserRole.ADMIN, UserRole.OWNER, UserRole.WORKER)
  findRecoveryAction(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
  ) {
    return this.incidents.findRecoveryAction(
      user,
      projectId,
      incidentId,
    );
  }
}