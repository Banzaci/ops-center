import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, UnrecoverableError } from 'bullmq';
import { z } from 'zod';
import { Logger } from '@nestjs/common';
import { MonitoringService } from './monitoring.service.js';
import {
  MONITORING_QUEUE,
  HEALTH_CHECK_JOB,
} from './monitoring.constants.js';

const healthCheckJobSchema = z.strictObject({
  serviceId: z.uuid(),
});

@Processor(MONITORING_QUEUE, {
  concurrency: 5,
  autorun: false,
})
export class MonitoringWorker extends WorkerHost {
  // Delegate health checks to the monitoring service.
  private readonly logger = new Logger(MonitoringWorker.name)
  
  constructor(
    private readonly monitoring: MonitoringService,
  ) {
    super();
  }

  // Validate and execute incoming monitoring jobs.
  async process(job: Job): Promise<void> {
    if (job.name !== HEALTH_CHECK_JOB) {
      throw new UnrecoverableError('Unsupported job type');
    }

    const result = healthCheckJobSchema.safeParse(job.data);

    if (!result.success) {
      throw new UnrecoverableError('Invalid job data');
    }

    await this.monitoring.runHealthCheck(
      result.data.serviceId,
    );

    const check = await this.monitoring.runHealthCheck(
      result.data.serviceId,
    );

    if (!check) {
      return;
    }

    const entry = {
      event: 'health_check_completed',
      serviceId: check.serviceId,
      status: check.status,
      statusCode: check.statusCode,
      durationMs: check.durationMs,
    };

    if (check.status === 'SUCCESS') {
      this.logger.log(entry);
    } else {
      this.logger.warn(entry);
    }
  }
}