import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { ServiceType } from '../../infrastructure/database/generated/prisma/enums.js';
import { HealthCheckStatus } from '../../infrastructure/database/generated/prisma/enums.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { projectReadScope } from '../projects/policies/project-access.policy.js';

export type CreateHealthCheckResultInput = {
  serviceId: string;
  status: HealthCheckStatus;
  statusCode: number | null;
  expectedStatusCode: number;
  durationMs: number;
  checkedAt: Date;
};

@Injectable()
export class MonitoringRepository {
  // Reuse the shared database connection pool.
  constructor(private readonly prisma: PrismaService) {}

  // Retrieve the most recent result for a service.
  findLatestResult(serviceId: string) {
    return this.prisma.healthCheckResult.findFirst({
      where: { serviceId },
      orderBy: [
        { checkedAt: 'desc' },
        { id: 'desc' },
      ],
    });
  }
  // Save health checks and incident changes atomically.
  async createResult(input: CreateHealthCheckResultInput) {
    return this.prisma.$transaction(async (tx) => {
      // Serialize monitoring writes for the same service.
      await tx.$queryRaw`
        SELECT "id"
        FROM "services"
        WHERE "id" = ${input.serviceId}::uuid
        FOR UPDATE
      `;

      const latest = await tx.healthCheckResult.findFirst({
        where: { serviceId: input.serviceId },
        orderBy: [
          { checkedAt: 'desc' },
          { id: 'desc' },
        ],
      });

      const result = await tx.healthCheckResult.create({
        data: input,
      });

      // Prevent older checks from changing current incident state.
      if (latest && latest.checkedAt > input.checkedAt) {
        return result;
      }

      const service = await tx.service.findUnique({
        where: { id: input.serviceId },
        select: { monitoringEnabled: true },
      });

      if (!service?.monitoringEnabled) {
        return result;
      }

      if (input.status === HealthCheckStatus.SUCCESS) {
        await tx.incident.updateMany({
          where: {
            serviceId: input.serviceId,
            resolvedAt: null,
          },
          data: {
            resolvedAt: input.checkedAt,
          },
        });

        return result;
      }

      if (
        input.status !== HealthCheckStatus.HTTP_STATUS_MISMATCH &&
        input.status !== HealthCheckStatus.TIMEOUT &&
        input.status !== HealthCheckStatus.NETWORK_ERROR
      ) {
        return result;
      }

      const incident = await tx.incident.findFirst({
        where: {
          serviceId: input.serviceId,
          resolvedAt: null,
        },
      });

      if (incident) {
        await tx.incident.update({
          where: { id: incident.id },
          data: {
            lastStatus: input.status,
            lastFailureAt: input.checkedAt,
            failureCount: { increment: 1 },
          },
        });
      } else {
        const openedIncident = await tx.incident.create({
          data: {
            serviceId: input.serviceId,
            initialStatus: input.status,
            lastStatus: input.status,
            openedAt: input.checkedAt,
            lastFailureAt: input.checkedAt,
          },
        });
        // Persist the event atomically with the new incident.
        await tx.outboxEvent.create({
          data: {
            type: 'INCIDENT_OPENED',
            payload: {
              incidentId: openedIncident.id,
              serviceId: input.serviceId,
            },
          },
        });
        return {
          ...result,
          openedIncidentId: openedIncident.id,
        };
      }

      return result;
    });
  }
  // Limit history retrieval to prevent unbounded database queries.
  findRecentResults(serviceId: string) {
    return this.prisma.healthCheckResult.findMany({
      where: { serviceId },
      orderBy: [
        { checkedAt: 'desc' },
        { id: 'desc' },
      ],
      take: 50,
    });
  }
  // Retrieve the current configuration for an enabled HTTP service.
  findEnabledService(serviceId: string) {
    return this.prisma.service.findFirst({
      where: {
        id: serviceId,
        type: ServiceType.HTTP,
        monitoringEnabled: true,
        healthCheckUrl: { not: null },
      },
      select: {
        id: true,
        healthCheckUrl: true,
        timeoutMs: true,
        expectedStatusCode: true,
      },
    });
  }
  // Retrieve all services requiring scheduled health checks.
  findEnabledServices() {
    return this.prisma.service.findMany({
      where: {
        type: ServiceType.HTTP,
        monitoringEnabled: true,
        healthCheckUrl: { not: null },
      },
      select: {
        id: true,
        intervalSeconds: true,
      },
    });
  }
  // Retrieve monitoring history within the user's project access scope.
  findServiceHistory(
    user: AuthenticatedUser,
    projectId: string,
    serviceId: string,
  ) {
    return this.prisma.service.findFirst({
      where: {
        id: serviceId,
        projectId,
        project: projectReadScope(user),
      },
      select: {
        id: true,
        name: true,
        monitoringEnabled: true,
        intervalSeconds: true,
        healthCheckResults: {
          orderBy: [
            { checkedAt: 'desc' },
            { id: 'desc' },
          ],
          take: 50,
        },
      },
    });
  }
  // Retrieve monitoring history for an internally verified target.
  findServiceHistoryForIncident(
    projectId: string,
    serviceId: string,
  ) {
    return this.prisma.service.findFirst({
      where: {
        id: serviceId,
        projectId,
      },
      select: {
        id: true,
        name: true,
        monitoringEnabled: true,
        intervalSeconds: true,
        healthCheckResults: {
          orderBy: [
            { checkedAt: 'desc' },
            { id: 'desc' },
          ],
          take: 50,
        },
      },
    });
  }
}