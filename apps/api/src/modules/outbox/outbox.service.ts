import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import { z } from 'zod';

import { OutboxRepository } from './outbox.repository.js';
import {
  AI_ANALYSIS_QUEUE,
  AI_ANALYSIS_JOB,
} from '../ai/ai-analysis.constants.js';

const incidentOpenedSchema = z.strictObject({
  incidentId: z.uuid(),
  serviceId: z.uuid(),
});

@Injectable()
export class OutboxService {
  private readonly logger = new Logger(OutboxService.name);

  constructor(
    private readonly repository: OutboxRepository,

    @InjectQueue(AI_ANALYSIS_QUEUE)
    private readonly aiQueue: Queue,
  ) {}

  async publishBatch() {
    const events = await this.repository.findUnpublished();

    for (const event of events) {
      try {
        const payload = incidentOpenedSchema.parse(
          event.payload,
        );

        // Reuse the incident ID to prevent duplicate jobs.
        await this.aiQueue.add(
          AI_ANALYSIS_JOB,
          payload,
          {
            jobId: payload.incidentId,
          },
        );

        // Mark as published only after BullMQ accepts the job.
        await this.repository.markPublished(event.id);
      } catch {
        // Leave the event unpublished so it can be retried.
        this.logger.error(
          `Failed to publish outbox event ${event.id}`,
        );
      }
    }
  }
}