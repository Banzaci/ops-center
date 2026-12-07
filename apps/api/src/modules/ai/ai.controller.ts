import {
  Controller,
  Post,
  HttpCode,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';

import { AiService } from './ai.service.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

@Controller('projects/:projectId/services/:serviceId/analysis')
@Roles(UserRole.ADMIN, UserRole.OWNER, UserRole.WORKER)
export class AiController {
  constructor(private readonly ai: AiService) {}

  // Generate an analysis for an authorized service.
  @Post()
  @HttpCode(200)
  analyzeService(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('serviceId', ParseUUIDPipe) serviceId: string,
  ) {
    return this.ai.analyzeService(user, projectId, serviceId);
  }
}