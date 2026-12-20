
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Job } from 'bullmq';

import { MonitoringWorker } from './monitoring.worker.js';
import type { MonitoringService } from './monitoring.service.js';
import { HEALTH_CHECK_JOB } from './monitoring.constants.js';

describe('MonitoringWorker', () => {
  const serviceId = 'eb61aeea-297c-43fe-87d6-7f7ad86a0e3c';
  const incidentId = '9b372a81-7fce-4d64-b822-df0bfe040904';

  const monitoring = {
    runHealthCheck: vi.fn(),
  };

  let worker: MonitoringWorker;

  const job = {
    name: HEALTH_CHECK_JOB,
    data: { serviceId },
  } as Job;

  const successfulCheck = {
    serviceId,
    status: 'SUCCESS',
    statusCode: 200,
    durationMs: 120,
  };

  const failedCheck = {
    serviceId,
    status: 'TIMEOUT',
    statusCode: null,
    durationMs: 100,
  };

  beforeEach(() => {
    vi.resetAllMocks();

    worker = new MonitoringWorker(
      monitoring as unknown as MonitoringService,
    );
  });

  it('should process a successful health check', async () => {
    monitoring.runHealthCheck.mockResolvedValue(
      successfulCheck,
    );

    await worker.process(job);

    expect(monitoring.runHealthCheck)
      .toHaveBeenCalledExactlyOnceWith(serviceId);
  });

  it('should process a failed health check', async () => {
    monitoring.runHealthCheck.mockResolvedValue(
      failedCheck,
    );

    await worker.process(job);

    expect(monitoring.runHealthCheck)
      .toHaveBeenCalledExactlyOnceWith(serviceId);
  });

  it('should process a newly opened incident', async () => {
    monitoring.runHealthCheck.mockResolvedValue({
      ...failedCheck,
      openedIncidentId: incidentId,
    });

    await worker.process(job);

    expect(monitoring.runHealthCheck)
      .toHaveBeenCalledExactlyOnceWith(serviceId);
  });

  it('should skip missing or disabled services', async () => {
    monitoring.runHealthCheck.mockResolvedValue(null);

    await expect(worker.process(job)).resolves.toBeUndefined();
  });

  it('should reject unsupported job types', async () => {
    await expect(
      worker.process({
        ...job,
        name: 'unsupported',
      } as Job),
    ).rejects.toThrow('Unsupported job type');

    expect(monitoring.runHealthCheck).not.toHaveBeenCalled();
  });

  it('should reject invalid job data', async () => {
    await expect(
      worker.process({
        ...job,
        data: {},
      } as Job),
    ).rejects.toThrow('Invalid job data');

    expect(monitoring.runHealthCheck).not.toHaveBeenCalled();
  });
});
