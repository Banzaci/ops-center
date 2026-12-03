import { Injectable, NotFoundException } from '@nestjs/common';
import { ServicesRepository } from './services.repository.js';
import type { CreateServiceDto } from './dto/create-service.dto.js';
import type { UpdateMonitoringDto } from './dto/update-monitoring.dto.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';

@Injectable()
export class ServicesService {
  // Separate business rules from database operations.
  constructor(private readonly repository: ServicesRepository) {}

  // Return services belonging to an accessible project.
  async findAll(user: AuthenticatedUser, projectId: string) {
    const services = await this.repository.findByProjectId(
      user,
      projectId,
    );

    if (services === null) {
      throw new NotFoundException('Project not found');
    }

    return services;
  }

  // Register a service within the user's write scope.
  async create(
    user: AuthenticatedUser,
    projectId: string,
    dto: CreateServiceDto,
  ) {
    const service = await this.repository.create(
      user,
      projectId,
      dto.name,
    );

    if (!service) {
      throw new NotFoundException('Project not found');
    }

    return service;
  }

  // Update monitoring within an accessible project.
  async updateMonitoring(
    user: AuthenticatedUser,
    projectId: string,
    serviceId: string,
    dto: UpdateMonitoringDto,
  ) {
    const service = await this.repository.updateMonitoring(
      user,
      projectId,
      serviceId,
      dto,
    );

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    return service;
  }
}