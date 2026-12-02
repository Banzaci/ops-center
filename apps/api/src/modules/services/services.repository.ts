import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { Prisma } from '../../infrastructure/database/generated/prisma/client.js';
import { UpdateMonitoringDto } from './dto/update-monitoring.dto.js';

@Injectable()
export class ServicesRepository {
  // Reuse the shared database connection pool.
  constructor(private readonly prisma: PrismaService) {}

  // Distinguish missing projects from projects without services.
  async findByProjectId(projectId: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: {
        services: {
          orderBy: { name: 'asc' },
        },
      },
    });

    return project?.services ?? null;
  }

  // Rely on the foreign key to enforce a valid project relationship.
  async create(projectId: string, name: string) {
    try {
      return await this.prisma.service.create({
        data: { projectId, name },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        return null;
      }

      throw error;
    }
  }

  // Scope the update to its parent project to preserve resource isolation.
  async updateMonitoring(
    projectId: string,
    serviceId: string,
    dto: UpdateMonitoringDto,
  ) {
    try {
      return await this.prisma.service.update({
        where: {
          id: serviceId,
          projectId,
        },
        data: {
          ...dto,
          type: 'HTTP',
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return null;
      }

      throw error;
    }
  }
}