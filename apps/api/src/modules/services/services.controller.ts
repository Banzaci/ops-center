import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';

import { ServicesService } from './services.service.js';
import {
  type CreateServiceDto,
  createServiceSchema,
} from './dto/create-service.dto.js';
import {
  type UpdateMonitoringDto,
  updateMonitoringSchema,
} from './dto/update-monitoring.dto.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

@Roles(UserRole.ADMIN, UserRole.OWNER)
@Controller('projects/:projectId/services')
export class ServicesController {
  // Keep HTTP handling independent of business logic.
  constructor(private readonly servicesService: ServicesService) {}

  // Retrieve services within the user's access scope.
  @Roles(UserRole.ADMIN, UserRole.OWNER, UserRole.WORKER)
  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
  ) {
    return this.servicesService.findAll(user, projectId);
  }

  // Register a service within an accessible project.
  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body({ schema: createServiceSchema }) dto: CreateServiceDto,
  ) {
    return this.servicesService.create(user, projectId, dto);
  }

  // Validate monitoring settings before updating a service.
  @Put(':serviceId/monitoring')
  updateMonitoring(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('serviceId', ParseUUIDPipe) serviceId: string,
    @Body({ schema: updateMonitoringSchema })
    dto: UpdateMonitoringDto,
  ) {
    return this.servicesService.updateMonitoring(
      user,
      projectId,
      serviceId,
      dto,
    );
  }
}