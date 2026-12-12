import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, UnrecoverableError } from 'bullmq';
import { z } from 'zod';
import { Logger } from '@nestjs/common';
import { MonitoringService } from './monitoring.service.js';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';

import {
  AI_ANALYSIS_QUEUE,
  AI_ANALYSIS_JOB,
} from '../ai/ai-analysis.constants.js';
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

    @InjectQueue(AI_ANALYSIS_QUEUE)
    private readonly aiQueue: Queue,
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
    if ('openedIncidentId' in check && typeof check.openedIncidentId === 'string') {
      this.logger.warn({
        event: 'incident_opened',
        incidentId: check.openedIncidentId,
        serviceId: check.serviceId,
      });
      try {
        await this.aiQueue.add(
          AI_ANALYSIS_JOB,
          {
            incidentId: check.openedIncidentId,
            serviceId: check.serviceId,
          },
          {
            jobId: check.openedIncidentId,
          },
        );

        this.logger.log({
          event: 'ai_analysis_queued',
          incidentId: check.openedIncidentId,
        });
      } catch {
        this.logger.error({
          event: 'ai_analysis_enqueue_failed',
          incidentId: check.openedIncidentId,
        });
      }
    }
  }
}