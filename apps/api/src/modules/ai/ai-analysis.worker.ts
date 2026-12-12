import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, UnrecoverableError } from 'bullmq';
import { z } from 'zod';
import { AiService } from './ai.service.js';
import { AiAnalysisRepository } from './ai-analysis.repository.js';
import {
  AI_ANALYSIS_QUEUE,
  AI_ANALYSIS_JOB,
} from './ai-analysis.constants.js';

const analysisJobSchema = z.strictObject({
  incidentId: z.uuid(),
  serviceId: z.uuid(),
});

@Processor(AI_ANALYSIS_QUEUE, {
  concurrency: 1,
})
export class AiAnalysisWorker extends WorkerHost {
  private readonly logger = new Logger(
    AiAnalysisWorker.name,
  );
  constructor(
    private readonly ai: AiService,
    private readonly repository: AiAnalysisRepository,
  ) {
    super();
  }

  async process(job: Job) {
    // Only accept supported jobs.
    if (job.name !== AI_ANALYSIS_JOB) {
      throw new UnrecoverableError('Unsupported job type');
    }

    const result = analysisJobSchema.safeParse(job.data);

    if (!result.success) {
      throw new UnrecoverableError('Invalid job data');
    }

    this.logger.log({
      event: 'ai_analysis_job_received',
      incidentId: result.data.incidentId,
      serviceId: result.data.serviceId,
    });

    const analysis = await this.ai.analyzeIncident(
      result.data.incidentId,
      result.data.serviceId,
    );

    await this.repository.save(
      result.data.incidentId,
      analysis,
    );

    this.logger.log({
      event: 'ai_incident_analysis_saved',
      incidentId: result.data.incidentId,
    });

    this.logger.log({
      event: 'ai_incident_analysis_completed',
      incidentId: result.data.incidentId,
      provider: analysis.provider,
    });

    return { status: 'analyzed' };
  }
}