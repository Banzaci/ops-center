import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MonitoringService } from './monitoring.service.js';
import type { MonitoringRepository } from './monitoring.repository.js';
import type { HttpCheckExecutor } from './executors/http-check.executor.js';

import { HealthCheckStatus } from '../../infrastructure/database/generated/prisma/enums.js';

describe('MonitoringService', () => {
  const repository = {
    findEnabledService: vi.fn(),
    createResult: vi.fn(),
  };

  const executor = {
    execute: vi.fn(),
  };

  const service = new MonitoringService(
    repository as unknown as MonitoringRepository,
    executor as unknown as HttpCheckExecutor,
  );

  const configuration = {
    id: 'service-1',
    healthCheckUrl: 'https://example.com/health',
    timeoutMs: 5000,
    expectedStatusCode: 200,
  };

  const result = {
    status: HealthCheckStatus.SUCCESS,
    statusCode: 200,
    expectedStatusCode: 200,
    durationMs: 120,
    checkedAt: new Date(),
  };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  // Execute and persist a successful health check.
  it('should execute and save a health check', async () => {
    repository.findEnabledService.mockResolvedValue(configuration);
    executor.execute.mockResolvedValue(result);

    const savedResult = {
      id: 'result-1',
      serviceId: configuration.id,
      ...result,
    };

    repository.createResult.mockResolvedValue(savedResult);

    expect(
      await service.runHealthCheck(configuration.id),
    ).toEqual(savedResult);

    expect(repository.findEnabledService)
      .toHaveBeenCalledWith(configuration.id);

    expect(executor.execute).toHaveBeenCalledWith(
      configuration.healthCheckUrl,
      configuration.timeoutMs,
      configuration.expectedStatusCode,
    );

    expect(repository.createResult).toHaveBeenCalledWith({
      serviceId: configuration.id,
      ...result,
    });
  });

  // Skip disabled or unavailable services.
  it('should skip unavailable services', async () => {
    repository.findEnabledService.mockResolvedValue(null);

    expect(await service.runHealthCheck('service-1'))
      .toBeNull();

    expect(executor.execute).not.toHaveBeenCalled();
    expect(repository.createResult).not.toHaveBeenCalled();
  });

  // Prevent execution without a configured URL.
  it('should skip services without a health check URL', async () => {
    repository.findEnabledService.mockResolvedValue({
      ...configuration,
      healthCheckUrl: null,
    });

    expect(await service.runHealthCheck(configuration.id))
      .toBeNull();

    expect(executor.execute).not.toHaveBeenCalled();
    expect(repository.createResult).not.toHaveBeenCalled();
  });

  // Preserve unsuccessful health checks in the history.
  it.each([
    HealthCheckStatus.TIMEOUT,
    HealthCheckStatus.NETWORK_ERROR,
    HealthCheckStatus.HTTP_STATUS_MISMATCH,
    HealthCheckStatus.SECURITY_BLOCKED,
    HealthCheckStatus.INTERNAL_ERROR,
  ])('should persist %s results', async (status) => {
    const failedResult = {
      ...result,
      status,
      statusCode:
        status === HealthCheckStatus.HTTP_STATUS_MISMATCH
          ? 503
          : null,
    };

    repository.findEnabledService.mockResolvedValue(configuration);
    executor.execute.mockResolvedValue(failedResult);

    await service.runHealthCheck(configuration.id);

    expect(repository.createResult).toHaveBeenCalledWith({
      serviceId: configuration.id,
      ...failedResult,
    });
  });

  // Allow database failures to reach the caller.
  it('should propagate database errors', async () => {
    repository.findEnabledService.mockRejectedValue(
      new Error('Database unavailable'),
    );

    await expect(
      service.runHealthCheck(configuration.id),
    ).rejects.toThrow('Database unavailable');

    expect(executor.execute).not.toHaveBeenCalled();
  });

  // Do not hide failures when saving results.
  it('should propagate persistence errors', async () => {
    repository.findEnabledService.mockResolvedValue(configuration);
    executor.execute.mockResolvedValue(result);

    repository.createResult.mockRejectedValue(
      new Error('Unable to save result'),
    );

    await expect(
      service.runHealthCheck(configuration.id),
    ).rejects.toThrow('Unable to save result');
  });
});