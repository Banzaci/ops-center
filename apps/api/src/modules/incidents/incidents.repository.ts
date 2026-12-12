import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { projectReadScope } from '../projects/policies/project-access.policy.js';

@Injectable()
export class IncidentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Verify that the user can access the project.
  findAccessibleProject(
    user: AuthenticatedUser,
    projectId: string,
  ) {
    return this.prisma.project.findFirst({
      where: {
        id: projectId,
        AND: [projectReadScope(user)],
      },
      select: { id: true },
    });
  }
  // Resolve the service associated with an incident.
  findAnalysisTarget(incidentId: string, serviceId: string) {
    return this.prisma.incident.findFirst({
      where: {
        id: incidentId,
        serviceId,
      },
      select: {
        id: true,
        serviceId: true,
        service: {
          select: {
            projectId: true,
          },
        },
      },
    });
  }
  // Retrieve recent incidents within the user's access scope.
  findByProject(
    user: AuthenticatedUser,
    projectId: string,
  ) {
    return this.prisma.incident.findMany({
      where: {
        service: {
          projectId,
          project: projectReadScope(user),
        },
      },
      include: {
        service: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: [
        { openedAt: 'desc' },
        { id: 'desc' },
      ],
      take: 100,
    });
  }
  // Retrieve recent incidents for an authorized service.
  findByService(
    user: AuthenticatedUser,
    projectId: string,
    serviceId: string,
  ) {
    return this.prisma.incident.findMany({
      where: {
        serviceId,
        service: {
          projectId,
          project: projectReadScope(user),
        },
      },
      select: {
        lastStatus: true,
        failureCount: true,
        openedAt: true,
        resolvedAt: true,
      },
      orderBy: [
        { openedAt: 'desc' },
        { id: 'desc' },
      ],
      take: 20,
    });
  }
  // Retrieve an analysis within the user's project scope.
  findIncidentAnalysis(
    user: AuthenticatedUser,
    projectId: string,
    incidentId: string,
  ) {
    return this.prisma.incident.findFirst({
      where: {
        id: incidentId,
        service: {
          projectId,
          project: projectReadScope(user),
        },
      },
      select: {
        id: true,
        analysis: true,
      },
    });
  }
  // Retrieve recent incidents for a verified analysis target.
  findForIncidentAnalysis(projectId: string, serviceId: string) {
    return this.prisma.incident.findMany({
      where: {
        serviceId,
        service: {
          projectId,
        },
      },
      select: {
        lastStatus: true,
        failureCount: true,
        openedAt: true,
        resolvedAt: true,
      },
      orderBy: [
        { openedAt: 'desc' },
        { id: 'desc' },
      ],
      take: 20,
    });
  }
}