import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Job } from 'bullmq';
import type { ConfigService } from '@nestjs/config';

import { MonitoringWorker } from './monitoring.worker.js';
import { MonitoringLifecycle } from './monitoring.lifecycle.js';
import type { MonitoringService } from './monitoring.service.js';
import type { MonitoringScheduler } from './monitoring.scheduler.js';
import type { EnvironmentVariables } from '../../config/env.validation.js';
import { HEALTH_CHECK_JOB } from './monitoring.constants.js';

const serviceId = '11111111-1111-4111-8111-111111111111';

describe('MonitoringWorker', () => {
  const monitoring = {
    runHealthCheck: vi.fn(),
  };

  const worker = new MonitoringWorker(
    monitoring as unknown as MonitoringService,
  );

  afterEach(() => {
    vi.resetAllMocks();
  });

  // Delegate valid jobs to the monitoring service.
  it('should execute valid jobs', async () => {
    await worker.process({
      name: HEALTH_CHECK_JOB,
      data: { serviceId },
    } as Job);

    expect(monitoring.runHealthCheck)
      .toHaveBeenCalledWith(serviceId);
  });

  // Reject unsupported job types and invalid data.
  it.each([
    { name: 'unknown', data: { serviceId } },
    { name: HEALTH_CHECK_JOB, data: { serviceId: 'invalid' } },
    { name: HEALTH_CHECK_JOB, data: {} },
  ])('should reject invalid jobs', async (job) => {
    await expect(worker.process(job as Job))
      .rejects.toThrow();

    expect(monitoring.runHealthCheck)
      .not.toHaveBeenCalled();
  });
});

describe('MonitoringLifecycle', () => {
  // Create isolated dependencies for each lifecycle test.
  function setup(enabled: boolean, environment: string) {
    const worker = {
      run: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
      on: vi.fn(),
    };

    const scheduler = {
      synchronize: vi.fn().mockResolvedValue(undefined),
    };

    const config = {
      getOrThrow: vi.fn((key: string) =>
        key === 'NODE_ENV' ? environment : enabled,
      ),
    };

    const lifecycle = new MonitoringLifecycle(
      config as unknown as ConfigService<EnvironmentVariables>,
      scheduler as unknown as MonitoringScheduler,
      { worker } as unknown as MonitoringWorker,
    );

    return { lifecycle, worker, scheduler };
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  // Keep automation disabled when requested or during tests.
  it.each([
    [false, 'development'],
    [true, 'test'],
  ])('should prevent automatic startup', async (enabled, env) => {
    const { lifecycle, worker, scheduler } = setup(enabled, env);

    lifecycle.onApplicationBootstrap();

    expect(worker.run).not.toHaveBeenCalled();
    expect(scheduler.synchronize).not.toHaveBeenCalled();

    await lifecycle.onModuleDestroy();
  });

  // Start monitoring, synchronize periodically and stop cleanly.
  it('should manage the monitoring lifecycle', async () => {
    vi.useFakeTimers();

    const { lifecycle, worker, scheduler } =
      setup(true, 'development');

    try {
      lifecycle.onApplicationBootstrap();

      expect(worker.run).toHaveBeenCalledOnce();
      expect(scheduler.synchronize).toHaveBeenCalledOnce();

      await vi.advanceTimersByTimeAsync(30_000);

      expect(scheduler.synchronize).toHaveBeenCalledTimes(2);
    } finally {
      await lifecycle.onModuleDestroy();
    }

    expect(worker.close).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(30_000);

    expect(scheduler.synchronize).toHaveBeenCalledTimes(2);
  });
});