
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Queue } from 'bullmq';

import { OutboxService } from './outbox.service.js';
import type { OutboxRepository } from './outbox.repository.js';
import { AI_ANALYSIS_JOB } from '../ai/ai-analysis.constants.js';

describe('OutboxService', () => {
  const incidentId = '550e8400-e29b-41d4-a716-446655440000';
  const serviceId = '550e8400-e29b-41d4-a716-446655440001';

  const event = {
    id: '550e8400-e29b-41d4-a716-446655440002',
    type: 'INCIDENT_OPENED',
    payload: {
      incidentId,
      serviceId,
    },
    publishedAt: null,
    createdAt: new Date(),
  };

  const repository = {
    findUnpublished: vi.fn(),
    markPublished: vi.fn(),
  };

  const queue = {
    add: vi.fn(),
  };

  let service: OutboxService;

  beforeEach(() => {
    vi.resetAllMocks();

    repository.findUnpublished.mockResolvedValue([event]);
    queue.add.mockResolvedValue({});

    service = new OutboxService(
      repository as unknown as OutboxRepository,
      queue as unknown as Queue,
    );
  });

  it('should publish an event using the incident ID', async () => {
    await service.publishBatch();

    expect(queue.add).toHaveBeenCalledWith(
      AI_ANALYSIS_JOB,
      event.payload,
      { jobId: incidentId },
    );

    expect(repository.markPublished)
      .toHaveBeenCalledWith(event.id);
  });

  it('should leave the event unpublished if Redis fails', async () => {
    queue.add.mockRejectedValueOnce(
      new Error('Redis unavailable'),
    );

    await service.publishBatch();

    expect(repository.markPublished).not.toHaveBeenCalled();
  });

  it('should reuse the same job ID when retrying', async () => {
    queue.add.mockRejectedValueOnce(
      new Error('Redis unavailable'),
    );

    await service.publishBatch();
    await service.publishBatch();

    expect(queue.add).toHaveBeenCalledTimes(2);

    expect(queue.add).toHaveBeenNthCalledWith(
      2,
      AI_ANALYSIS_JOB,
      event.payload,
      { jobId: incidentId },
    );

    expect(repository.markPublished).toHaveBeenCalledOnce();
  });

  it('should reject invalid event payloads', async () => {
    repository.findUnpublished.mockResolvedValue([
      {
        ...event,
        payload: {},
      },
    ]);

    await service.publishBatch();

    expect(queue.add).not.toHaveBeenCalled();
    expect(repository.markPublished).not.toHaveBeenCalled();
  });

  it('should do nothing when there are no events', async () => {
    repository.findUnpublished.mockResolvedValue([]);

    await service.publishBatch();

    expect(queue.add).not.toHaveBeenCalled();
    expect(repository.markPublished).not.toHaveBeenCalled();
  });
});
