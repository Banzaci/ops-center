
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Job, Queue } from 'bullmq';

import { MonitoringWorker } from './monitoring.worker.js';
import type { MonitoringService } from './monitoring.service.js';
import { HEALTH_CHECK_JOB } from './monitoring.constants.js';
import { AI_ANALYSIS_JOB } from '../ai/ai-analysis.constants.js';

describe('MonitoringWorker', () => {
  const serviceId = 'eb61aeea-297c-43fe-87d6-7f7ad86a0e3c';
  const incidentId = '9b372a81-7fce-4d64-b822-df0bfe040904';

  const monitoring = {
    runHealthCheck: vi.fn(),
  };

  const queue = {
    add: vi.fn(),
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

    queue.add.mockResolvedValue(undefined);

    worker = new MonitoringWorker(
      monitoring as unknown as MonitoringService,
      queue as unknown as Queue,
    );
  });

  // Healthy services do not require AI analysis.
  it('should not enqueue analysis for a successful check', async () => {
    monitoring.runHealthCheck.mockResolvedValue(
      successfulCheck,
    );

    await worker.process(job);

    expect(monitoring.runHealthCheck)
      .toHaveBeenCalledExactlyOnceWith(serviceId);

    expect(queue.add).not.toHaveBeenCalled();
  });

  // An existing incident must not trigger another analysis.
  it('should not enqueue analysis for an existing incident', async () => {
    monitoring.runHealthCheck.mockResolvedValue(
      failedCheck,
    );

    await worker.process(job);

    expect(queue.add).not.toHaveBeenCalled();
  });

  // A newly opened incident requires AI analysis.
  it('should enqueue analysis for a new incident', async () => {
    monitoring.runHealthCheck.mockResolvedValue({
      ...failedCheck,
      openedIncidentId: incidentId,
    });

    await worker.process(job);

    expect(queue.add).toHaveBeenCalledTimes(1);

    expect(queue.add).toHaveBeenCalledWith(
      AI_ANALYSIS_JOB,
      {
        incidentId,
        serviceId,
      },
      {
        jobId: incidentId,
      },
    );
  });

  // Skip services that are no longer monitored.
  it('should skip missing or disabled services', async () => {
    monitoring.runHealthCheck.mockResolvedValue(null);

    await worker.process(job);

    expect(queue.add).not.toHaveBeenCalled();
  });

  // Monitoring must not fail because the AI queue is unavailable.
  it('should continue when enqueueing analysis fails', async () => {
    monitoring.runHealthCheck.mockResolvedValue({
      ...failedCheck,
      openedIncidentId: incidentId,
    });

    queue.add.mockRejectedValue(
      new Error('Redis unavailable'),
    );

    await expect(worker.process(job)).resolves.not.toThrow;
    expect(queue.add).toHaveBeenCalledTimes(1);
  });
});
