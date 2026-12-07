import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';

import { LogsService } from './logs.service.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

@Controller('projects/:projectId/services/:serviceId/logs')
@Roles(UserRole.ADMIN, UserRole.OWNER, UserRole.WORKER)
export class LogsController {
  constructor(private readonly logs: LogsService) {}

  // Return monitoring logs for an authorized service.
  @Get()
  findByService(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('serviceId', ParseUUIDPipe) serviceId: string,
  ) {
    return this.logs.findByService(
      user,
      projectId,
      serviceId,
    );
  }
}