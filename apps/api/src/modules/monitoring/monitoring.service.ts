
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { MonitoringRepository } from './monitoring.repository.js';
import { HttpCheckExecutor } from './executors/http-check.executor.js';
import { HealthCheckStatus } from '../../infrastructure/database/generated/prisma/enums.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';

type ServiceHistory = NonNullable<
  Awaited<
    ReturnType<MonitoringRepository['findServiceHistory']>
  >
>;

@Injectable()
export class MonitoringService {
  constructor(
    private readonly repository: MonitoringRepository,
    private readonly executor: HttpCheckExecutor,
  ) {}

  // Execute monitoring only for enabled services.
  async runHealthCheck(serviceId: string) {
    const service =
      await this.repository.findEnabledService(serviceId);

    if (!service?.healthCheckUrl) {
      return null;
    }

    const result = await this.executor.execute(
      service.healthCheckUrl,
      service.timeoutMs,
      service.expectedStatusCode,
    );

    return this.repository.createResult({
      serviceId: service.id,
      ...result,
    });
  }

  // Retrieve monitoring data within the user's access scope.
  async getServiceMonitoring(
    user: AuthenticatedUser,
    projectId: string,
    serviceId: string,
  ) {
    const service = await this.repository.findServiceHistory(
      user,
      projectId,
      serviceId,
    );

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    return this.calculateStatistics(service);
  }

  // Retrieve monitoring data for a verified internal target.
  async getServiceMonitoringForIncident(
    projectId: string,
    serviceId: string,
  ) {
    const service =
      await this.repository.findServiceHistoryForIncident(
        projectId,
        serviceId,
      );

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    return this.calculateStatistics(service);
  }

  // Reuse the same statistics for both analysis paths.
  private calculateStatistics(service: ServiceHistory) {
    const results = service.healthCheckResults;
    const totalChecks = results.length;

    const successfulChecks = results.filter(
      (result) => result.status === HealthCheckStatus.SUCCESS,
    ).length;

    const averageDurationMs = totalChecks
      ? Math.round(
          results.reduce(
            (sum, result) => sum + result.durationMs,
            0,
          ) / totalChecks,
        )
      : null;

    const successRate = totalChecks
      ? Math.round((successfulChecks / totalChecks) * 1000) / 10
      : null;

    return {
      serviceId: service.id,
      name: service.name,
      monitoringEnabled: service.monitoringEnabled,
      intervalSeconds: service.intervalSeconds,
      status: service.monitoringEnabled
        ? results[0]?.status ?? 'UNKNOWN'
        : 'DISABLED',
      lastCheckedAt: results[0]?.checkedAt ?? null,
      totalChecks,
      successfulChecks,
      failedChecks: totalChecks - successfulChecks,
      averageDurationMs,
      successRate,
      history: results,
    };
  }
}
