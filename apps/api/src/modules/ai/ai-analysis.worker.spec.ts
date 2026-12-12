
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UnrecoverableError, type Job } from 'bullmq';

import { AiAnalysisWorker } from './ai-analysis.worker.js';
import { AiService } from './ai.service.js';
import { AiAnalysisRepository } from './ai-analysis.repository.js';
import { AI_ANALYSIS_JOB } from './ai-analysis.constants.js';

describe('AiAnalysisWorker', () => {
  const incidentId = '9b372a81-7fce-4d64-b822-df0bfe040904';
  const serviceId = 'eb61aeea-297c-43fe-87d6-7f7ad86a0e3c';

  const report = {
    provider: 'mock',
    analysis: {
      summary: 'Service timeout',
      recommendations: [],
    },
  };

  const ai = {
    analyzeIncident: vi.fn(),
  };

  const repository = {
    save: vi.fn(),
  };

  let worker: AiAnalysisWorker;

  const createJob = (
    name = AI_ANALYSIS_JOB,
    data: unknown = { incidentId, serviceId },
  ) =>
    ({ name, data }) as Job;

  beforeEach(() => {
    vi.resetAllMocks();

    ai.analyzeIncident.mockResolvedValue(report);
    repository.save.mockResolvedValue(undefined);

    worker = new AiAnalysisWorker(
      ai as unknown as AiService,
      repository as unknown as AiAnalysisRepository,
    );
  });

  // A valid job must analyze and persist the incident.
  it('should analyze and save a valid incident', async () => {
    const result = await worker.process(createJob());

    expect(ai.analyzeIncident).toHaveBeenCalledTimes(1);

    expect(ai.analyzeIncident).toHaveBeenCalledWith(
      incidentId,
      serviceId,
    );

    expect(repository.save).toHaveBeenCalledTimes(1);

    expect(repository.save).toHaveBeenCalledWith(
      incidentId,
      report,
    );

    expect(result).toEqual({ status: 'analyzed' });
  });

  // Reject unsupported jobs before accessing any dependency.
  it('should reject unsupported job types', async () => {
    await expect(
      worker.process(createJob('unknown-job')),
    ).rejects.toThrow(UnrecoverableError);

    expect(ai.analyzeIncident).not.toHaveBeenCalled();
    expect(repository.save).not.toHaveBeenCalled();
  });

  // Reject invalid identifiers.
  it('should reject invalid job data', async () => {
    const job = createJob(AI_ANALYSIS_JOB, {
      incidentId: 'invalid-id',
      serviceId,
    });

    await expect(
      worker.process(job),
    ).rejects.toThrow(UnrecoverableError);

    expect(ai.analyzeIncident).not.toHaveBeenCalled();
    expect(repository.save).not.toHaveBeenCalled();
  });

  // Never save an unsuccessful AI analysis.
  it('should handle AI analysis failure', async () => {
    ai.analyzeIncident.mockRejectedValue(
      new Error('AI unavailable'),
    );

    await expect(
      worker.process(createJob()),
    ).rejects.toThrow('AI unavailable');

    expect(repository.save).not.toHaveBeenCalled();
  });

  // Do not complete a job if persistence fails.
  it('should handle database failure', async () => {
    repository.save.mockRejectedValue(
      new Error('Database unavailable'),
    );

    await expect(
      worker.process(createJob()),
    ).rejects.toThrow('Database unavailable');
  });
});
