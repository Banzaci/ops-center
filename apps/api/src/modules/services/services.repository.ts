import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { Prisma } from '../../infrastructure/database/generated/prisma/client.js';
import { ServiceType } from '../../infrastructure/database/generated/prisma/enums.js';
import type { UpdateMonitoringDto } from './dto/update-monitoring.dto.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';

import {
  projectReadScope,
  projectWriteScope,
} from '../projects/policies/project-access.policy.js';

@Injectable()
export class ServicesRepository {
  // Reuse the shared database connection pool.
  constructor(private readonly prisma: PrismaService) {}

  // Retrieve services within the user's project access scope.
  async findByProjectId(
    user: AuthenticatedUser,
    projectId: string,
  ) {
    const project = await this.prisma.project.findUnique({
      where: {
        id: projectId,
        AND: projectReadScope(user),
      },
      select: {
        services: {
          orderBy: { name: 'asc' },
        },
      },
    });

    return project?.services ?? null;
  }

  // Register a service only within a writable project.
  async create(
    user: AuthenticatedUser,
    projectId: string,
    name: string,
  ) {
    try {
      return await this.prisma.service.create({
        data: {
          name,
          project: {
            connect: {
              id: projectId,
              AND: projectWriteScope(user),
            },
          },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        ['P2003', 'P2018', 'P2025'].includes(error.code)
      ) {
        return null;
      }

      throw error;
    }
  }

  // Restrict monitoring updates to writable projects.
  async updateMonitoring(
    user: AuthenticatedUser,
    projectId: string,
    serviceId: string,
    dto: UpdateMonitoringDto,
  ) {
    try {
      return await this.prisma.service.update({
        where: {
          id: serviceId,
          projectId,
          project: {
            is: projectWriteScope(user),
          },
        },
        data: {
          ...dto,
          type: ServiceType.HTTP,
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