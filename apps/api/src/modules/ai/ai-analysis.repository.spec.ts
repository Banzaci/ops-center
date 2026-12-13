
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AiAnalysisRepository } from './ai-analysis.repository.js';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';

describe('AiAnalysisRepository', () => {
  const incidentId = '9b372a81-7fce-4d64-b822-df0bfe040904';

  const report: Parameters<AiAnalysisRepository['save']>[1] = {
    provider: 'mock',
    context: {
      serviceId: 'eb61aeea-297c-43fe-87d6-7f7ad86a0e3c',
      status: 'TIMEOUT',
      successRate: 94,
      averageDurationMs: 1745,
      totalChecks: 50,
      failedChecks: 3,
    },
    analysis: {
      summary: 'Service timeout',
      recommendations: ['Investigate timeout'],
      evidence: {
        incidentsReviewed: 20,
        openIncidents: 1,
        logsReviewed: 0,
        failedChecksInLogs: 0,
      },
    },
    toolExecutions: {
      getRecentIncidents: {
        status: 'completed',
        records: 20,
      },
      getRecentLogs: {
        status: 'completed',
        records: 0,
      },
    },
    analyzedAt: '2026-12-12T11:22:25.959Z',
  };

  const tx = {
    incidentAnalysis: {
      upsert: vi.fn(),
    },
    incident: {
      findUniqueOrThrow: vi.fn(),
    },
    recoveryAction: {
      createMany: vi.fn(),
    },
  };

  const prisma = {
    ...tx,
    $transaction: vi.fn(),
  };

  let repository: AiAnalysisRepository;

  beforeEach(() => {
    vi.resetAllMocks();

    repository = new AiAnalysisRepository(
      prisma as unknown as PrismaService,
    );

    prisma.$transaction.mockImplementation(
      (callback) => callback(tx),
    );

    tx.incident.findUniqueOrThrow.mockResolvedValue({
      resolvedAt: null,
    });
  });

  // Save the report using the incident as its unique key.
  it('should upsert an incident analysis', async () => {
    await repository.save(incidentId, report);

    expect(
      prisma.incidentAnalysis.upsert,
    ).toHaveBeenCalledTimes(1);

    expect(
      prisma.incidentAnalysis.upsert,
    ).toHaveBeenCalledWith({
      where: { incidentId },
      create: {
        incidentId,
        report,
      },
      update: {
        report,
      },
    });
  });

  // Return the persisted database record.
  it('should return the saved analysis', async () => {
    const saved = {
      incidentId,
      report,
      createdAt: new Date(),
    };

    prisma.incidentAnalysis.upsert.mockResolvedValue(saved);

    expect(
      await repository.save(incidentId, report),
    ).toBe(saved);
  });

  // Propagate database errors to the worker.
  it('should propagate database errors', async () => {
    prisma.incidentAnalysis.upsert.mockRejectedValue(
      new Error('Database unavailable'),
    );

    await expect(
      repository.save(incidentId, report),
    ).rejects.toThrow('Database unavailable');
  });

  it('should create a recovery proposal for an open incident', async () => {
    await repository.save(incidentId, report);

    expect(tx.recoveryAction.createMany).toHaveBeenCalledWith({
      data: {
        incidentId,
        type: 'RECHECK_SERVICE',
        reason: 'Verify the current health of the service.',
      },
      skipDuplicates: true,
    });
  });

  it('should not propose recovery for a resolved incident', async () => {
    tx.incident.findUniqueOrThrow.mockResolvedValue({
      resolvedAt: new Date(),
    });

    await repository.save(incidentId, report);

    expect(tx.recoveryAction.createMany).not.toHaveBeenCalled();
  });
});
