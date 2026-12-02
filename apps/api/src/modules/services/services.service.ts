import { Injectable, NotFoundException } from '@nestjs/common';
import { ServicesRepository } from './services.repository.js';
import type { CreateServiceDto } from './dto/create-service.dto.js';
import { UpdateMonitoringDto } from './dto/update-monitoring.dto.js';

@Injectable()
export class ServicesService {
  // Separate business rules from database operations.
  constructor(private readonly repository: ServicesRepository) {}

  // Return a meaningful error when the parent project is missing.
  async findAll(projectId: string) {
    const services = await this.repository.findByProjectId(projectId);

    if (services === null) {
      throw new NotFoundException('Project not found');
    }

    return services;
  }

  // Translate a missing project into an application-level error.
  async create(projectId: string, dto: CreateServiceDto) {
    const service = await this.repository.create(projectId, dto.name);

    if (!service) {
      throw new NotFoundException('Project not found');
    }

    return service;
  }

  // Translate missing services into predictable application errors.
  async updateMonitoring(
    projectId: string,
    serviceId: string,
    dto: UpdateMonitoringDto,
  ) {
    const service = await this.repository.updateMonitoring(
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