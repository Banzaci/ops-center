import { randomUUID } from 'node:crypto';
import { Queue, QueueEvents, Worker } from 'bullmq';
import { describe, expect, it, vi } from 'vitest';

import { MonitoringScheduler } from '../src/modules/monitoring/monitoring.scheduler.js';
import { MonitoringWorker } from '../src/modules/monitoring/monitoring.worker.js';
import type { MonitoringRepository } from '../src/modules/monitoring/monitoring.repository.js';
import type { MonitoringService } from '../src/modules/monitoring/monitoring.service.js';
import { MONITORING_QUEUE } from '../src/modules/monitoring/monitoring.constants.js';

describe('Monitoring automation integration', () => {
  // Verify scheduled jobs using Redis without external HTTP requests.
  it('should schedule, execute, update and remove jobs', async () => {
    if (
      process.env.NODE_ENV !== 'test' ||
      process.env.REDIS_HOST !== '127.0.0.1' ||
      process.env.REDIS_PORT !== '6379' ||
      process.env.REDIS_PASSWORD !== 'dhjskla765fdshj555' ||
      process.env.REDIS_DB !== '11'
    ) {
      throw new Error('Local test Redis is required');
    }

    const connection = {
      host: '127.0.0.1',
      port: 6379,
      password: process.env.REDIS_PASSWORD,
      db: process.env.REDIS_DB,
    };

    const prefix = `ops-center-test-${randomUUID()}`;
    const serviceId = randomUUID();

    const queue = new Queue(MONITORING_QUEUE, {
      connection,
      prefix,
    });

    const events = new QueueEvents(MONITORING_QUEUE, {
      connection,
      prefix,
    });

    const repository = {
      findEnabledServices: vi.fn(),
    };

    const monitoring = {
      runHealthCheck: vi.fn().mockResolvedValue(undefined),
    };

    const scheduler = new MonitoringScheduler(
      queue,
      repository as unknown as MonitoringRepository,
    );

    const processor = new MonitoringWorker(
      monitoring as unknown as MonitoringService,
    );

    let worker: Worker | undefined;

    try {
      await events.waitUntilReady();

      const job = await scheduler.schedule(serviceId, 60);

      worker = new Worker(
        MONITORING_QUEUE,
        (job) => processor.process(job),
        { connection, prefix },
      );

      await job.waitUntilFinished(events, 10_000);

      expect(monitoring.runHealthCheck)
        .toHaveBeenCalledWith(serviceId);

      await worker.close();
      worker = undefined;

      // Update the monitoring interval.
      repository.findEnabledServices.mockResolvedValue([
        { id: serviceId, intervalSeconds: 120 },
      ]);

      await scheduler.synchronize();

      const schedules = await queue.getJobSchedulers(0, -1);

      expect(schedules).toHaveLength(1);
      expect(Number(schedules[0].every)).toBe(120_000);

      // Disable monitoring and remove its schedule.
      repository.findEnabledServices.mockResolvedValue([]);

      await scheduler.synchronize();

      expect(await queue.getJobSchedulers(0, -1))
        .toHaveLength(0);
    } finally {
      await worker?.close();
      await events.close();

      try {
        await queue.obliterate({ force: true });
      } finally {
        await queue.close();
      }
    }
  }, 20_000);
});