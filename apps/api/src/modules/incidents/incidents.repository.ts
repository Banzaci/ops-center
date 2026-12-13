import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { projectReadScope } from '../projects/policies/project-access.policy.js';
import { HealthCheckStatus, UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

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

  // Only allow one decision per recovery action.
  async decideRecoveryAction(
    user: AuthenticatedUser,
    projectId: string,
    incidentId: string,
    decision: 'APPROVED' | 'REJECTED',
  ) {
    const scope = {
      incidentId,
      incident: {
        service: {
          projectId,
          ...(user.role === UserRole.ADMIN
            ? {}
            : { project: { ownerId: user.id } }),
        },
      },
    };

    const result = await this.prisma.recoveryAction.updateMany({
      where: {
        ...scope,
        status: 'PENDING',
        incident: {
          ...scope.incident,
          ...(decision === 'APPROVED'
            ? { resolvedAt: null }
            : {}),
        },
      },
      data: {
        status: decision,
        decidedById: user.id,
        decidedAt: new Date(),
      },
    });

    if (result.count === 1) {
      return 'updated';
    }

    const action = await this.prisma.recoveryAction.findFirst({
      where: scope,
      select: { incidentId: true },
    });

    return action ? 'conflict' : 'not_found';
  }

  // Claim an approved action before executing it.
  async claimRecoveryAction(
    user: AuthenticatedUser,
    projectId: string,
    incidentId: string,
  ) {
    const scope = {
      incidentId,
      incident: {
        service: {
          projectId,
          ...(user.role === UserRole.ADMIN
            ? {}
            : { project: { ownerId: user.id } }),
        },
      },
    };

    const action = await this.prisma.recoveryAction.findFirst({
      where: scope,
      select: {
        incident: {
          select: { serviceId: true },
        },
      },
    });

    if (!action) {
      return { status: 'not_found' } as const;
    }

    const result = await this.prisma.recoveryAction.updateMany({
      where: {
        ...scope,
        status: 'APPROVED',
        type: 'RECHECK_SERVICE',
        incident: {
          ...scope.incident,
          resolvedAt: null,
        },
      },
      data: {
        status: 'EXECUTING',
      },
    });

    if (result.count !== 1) {
      return { status: 'conflict' } as const;
    }

    return {
      status: 'claimed',
      serviceId: action.incident.serviceId,
    } as const;
  }

  // Persist the final execution result.
  finishRecoveryAction(
    incidentId: string,
    status: 'SUCCEEDED' | 'FAILED',
    resultStatus: HealthCheckStatus | null,
    failureReason: string | null,
  ) {
    return this.prisma.recoveryAction.update({
      where: {
        incidentId,
        status: 'EXECUTING',
      },
      data: {
        status,
        resultStatus,
        failureReason,
        finishedAt: new Date(),
      },
    });
  }

  // Retrieve recovery actions within the user's project scope.
  findRecoveryAction(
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
        recoveryAction: true,
        service: {
          select: {
            project: {
              select: {
                ownerId: true,
              },
            },
          },
        },
      },
    });
  }
}