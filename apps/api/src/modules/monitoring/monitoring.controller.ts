import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';

import { MonitoringService } from './monitoring.service.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

@Controller('projects/:projectId/services/:serviceId/monitoring')
@Roles(UserRole.ADMIN, UserRole.OWNER, UserRole.WORKER)
export class MonitoringController {
  constructor(
    private readonly monitoring: MonitoringService,
  ) {}

  // Return monitoring statistics and history for an accessible service.
  @Get()
  getMonitoring(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('serviceId', ParseUUIDPipe) serviceId: string,
  ) {
    return this.monitoring.getServiceMonitoring(
      user,
      projectId,
      serviceId,
    );
  }
}