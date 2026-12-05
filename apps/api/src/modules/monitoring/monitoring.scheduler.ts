import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';

import { MonitoringRepository } from './monitoring.repository.js';

import {
  MONITORING_QUEUE,
  HEALTH_CHECK_JOB,
} from './monitoring.constants.js';

@Injectable()
export class MonitoringScheduler {
  // Reuse the queue and database repository.
  constructor(
    @InjectQueue(MONITORING_QUEUE)
    private readonly queue: Queue,
    private readonly repository: MonitoringRepository,
  ) {}

  // Identify each schedule by its service.
  private getSchedulerId(serviceId: string): string {
    return `monitoring-${serviceId}`;
  }

  // Create or update a recurring health check.
  async schedule(serviceId: string, intervalSeconds: number) {
    return this.queue.upsertJobScheduler(
      this.getSchedulerId(serviceId),
      {
        every: intervalSeconds * 1000,
      },
      {
        name: HEALTH_CHECK_JOB,
        data: { serviceId },
        opts: {
          removeOnComplete: 1000,
          removeOnFail: 1000,
        },
      },
    );
  }

  // Stop scheduling future health checks.
  async remove(serviceId: string) {
    return this.queue.removeJobScheduler(
      this.getSchedulerId(serviceId),
    );
  }

  // Keep scheduled jobs consistent with database settings.
  async synchronize(): Promise<void> {
    const services = await this.repository.findEnabledServices();
    const schedulers = await this.queue.getJobSchedulers(0, -1);

    const existing = new Map(
      schedulers.map((scheduler) => [scheduler.key, scheduler]),
    );

    const expectedIds = new Set(
      services.map((service) => this.getSchedulerId(service.id)),
    );

    for (const service of services) {
      const schedulerId = this.getSchedulerId(service.id);
      const scheduler = existing.get(schedulerId);

      if (
        !scheduler ||
        Number(scheduler.every) !== service.intervalSeconds * 1000
      ) {
        await this.schedule(service.id, service.intervalSeconds);
      }
    }

    for (const scheduler of schedulers) {
      if (
        scheduler.key.startsWith('monitoring-') &&
        !expectedIds.has(scheduler.key)
      ) {
        await this.queue.removeJobScheduler(scheduler.key);
      }
    }
  }
}