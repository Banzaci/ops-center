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

@Roles('ADMIN', 'OWNER')
@Controller('projects/:projectId/services')
export class ServicesController {
  // Keep HTTP handling independent of business logic.
  constructor(private readonly servicesService: ServicesService) {}

  // Retrieve services belonging to a validated project identifier.
  @Get()
  findAll(@Param('projectId', ParseUUIDPipe) projectId: string) {
    return this.servicesService.findAll(projectId);
  }

  // Validate the request before registering a service.
  @Post()
  create(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body({ schema: createServiceSchema }) dto: CreateServiceDto,
  ) {
    return this.servicesService.create(projectId, dto);
  }
  // Validate monitoring settings before delegating configuration changes.
  @Put(':serviceId/monitoring')
  updateMonitoring(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('serviceId', ParseUUIDPipe) serviceId: string,
    @Body({ schema: updateMonitoringSchema })
    dto: UpdateMonitoringDto,
  ) {
    return this.servicesService.updateMonitoring(
      projectId,
      serviceId,
      dto,
    );
  }
}