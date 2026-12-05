import { describe, expect, it, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';

import { MonitoringService } from './monitoring.service.js';
import type { MonitoringRepository } from './monitoring.repository.js';
import type { HttpCheckExecutor } from './executors/http-check.executor.js';

import {
  HealthCheckStatus,
  UserRole,
} from '../../infrastructure/database/generated/prisma/enums.js';

describe('Monitoring statistics', () => {
  const user = {
    id: 'user-id',
    role: UserRole.OWNER,
  };

  // Create isolated dependencies for statistics tests.
  function setup() {
    const repository = {
      findServiceHistory: vi.fn(),
    };

    const service = new MonitoringService(
      repository as unknown as MonitoringRepository,
      {} as HttpCheckExecutor,
    );

    return { service, repository };
  }

  // Calculate statistics from available results.
  it('should calculate monitoring statistics', async () => {
    const { service, repository } = setup();

    repository.findServiceHistory.mockResolvedValue({
      id: 'service-id',
      name: 'Backend API',
      monitoringEnabled: true,
      intervalSeconds: 60,
      healthCheckResults: [
        {
          status: HealthCheckStatus.SUCCESS,
          durationMs: 100,
          checkedAt: new Date(),
        },
        {
          status: HealthCheckStatus.TIMEOUT,
          durationMs: 500,
          checkedAt: new Date(),
        },
      ],
    });

    const result = await service.getServiceMonitoring(
      user,
      'project-id',
      'service-id',
    );

    expect(result.totalChecks).toBe(2);
    expect(result.successfulChecks).toBe(1);
    expect(result.failedChecks).toBe(1);
    expect(result.successRate).toBe(50);
    expect(result.averageDurationMs).toBe(300);
    expect(result.status).toBe(HealthCheckStatus.SUCCESS);
  });

  // Avoid misleading statistics before the first check.
  it('should handle empty monitoring history', async () => {
    const { service, repository } = setup();

    repository.findServiceHistory.mockResolvedValue({
      id: 'service-id',
      monitoringEnabled: true,
      healthCheckResults: [],
    });

    const result = await service.getServiceMonitoring(
      user,
      'project-id',
      'service-id',
    );

    expect(result.status).toBe('UNKNOWN');
    expect(result.totalChecks).toBe(0);
    expect(result.successRate).toBeNull();
    expect(result.averageDurationMs).toBeNull();
  });

  // Reject missing or inaccessible services.
  it('should reject inaccessible services', async () => {
    const { service, repository } = setup();

    repository.findServiceHistory.mockResolvedValue(null);

    await expect(
      service.getServiceMonitoring(
        user,
        'project-id',
        'service-id',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});