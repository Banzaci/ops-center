import { describe, expect, it, vi } from 'vitest';
import {
  BadGatewayException,
  NotFoundException,
} from '@nestjs/common';

import { AiService } from './ai.service.js';
import { MockAiProvider } from './providers/mock-ai.provider.js';

import type { MonitoringService } from '../monitoring/monitoring.service.js';
import type { IncidentsService } from '../incidents/incidents.service.js';
import type { LogsService } from '../logs/logs.service.js';

import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

describe('AiService', () => {
  const user = {
    id: 'user-id',
    role: UserRole.OWNER,
  };

  // Create isolated dependencies without external AI calls.
  function setup() {
    const monitoring = {
      getServiceMonitoring: vi.fn().mockResolvedValue({
        monitoringEnabled: true,
        successRate: 80,
        averageDurationMs: 150,
        totalChecks: 10,
        failedChecks: 2,
        history: [{ status: 'TIMEOUT' }],
      }),
    };

    const incidents = {
      findByService: vi.fn().mockResolvedValue([
        {
          lastStatus: 'TIMEOUT',
          failureCount: 2,
          openedAt: new Date(),
          resolvedAt: null,
        },
      ]),
    };

    const logs = {
      findByService: vi.fn().mockResolvedValue([
        {
          status: 'TIMEOUT',
          durationMs: 5000,
          statusCode: null,
          timestamp: new Date().toISOString(),
        },
      ]),
    };

    const provider = new MockAiProvider();

    const service = new AiService(
      monitoring as unknown as MonitoringService,
      incidents as unknown as IncidentsService,
      logs as unknown as LogsService,
      provider,
    );

    return {
      service,
      monitoring,
      incidents,
      logs,
      provider,
    };
  }

  // Verify analysis for every health check status.
  it.each([
    'SUCCESS',
    'TIMEOUT',
    'NETWORK_ERROR',
    'HTTP_STATUS_MISMATCH',
    'SECURITY_BLOCKED',
    'INTERNAL_ERROR',
  ])('should analyze %s', async (status) => {
    const { service, monitoring } = setup();

    monitoring.getServiceMonitoring.mockResolvedValue({
      monitoringEnabled: true,
      successRate: 80,
      averageDurationMs: 150,
      totalChecks: 10,
      failedChecks: 2,
      history: [{ status }],
    });

    const result = await service.analyzeService(
      user,
      'project-id',
      'service-id',
    );

    expect(result.provider).toBe('mock');
    expect(result.context.status).toBe(status);
    expect(result.analysis.summary).toBeTruthy();
    expect(result.analysis.recommendations.length)
      .toBeGreaterThan(0);
  });

  // Verify incident and log evidence collection.
  it('should analyze incidents and logs', async () => {
    const { service, incidents, logs } = setup();

    const result = await service.analyzeService(
      user,
      'project-id',
      'service-id',
    );

    expect(result.analysis.evidence).toEqual({
      incidentsReviewed: 1,
      openIncidents: 1,
      logsReviewed: 1,
      failedChecksInLogs: 1,
    });

    expect(incidents.findByService).toHaveBeenCalledWith(
      user,
      'project-id',
      'service-id',
    );

    expect(logs.findByService).toHaveBeenCalledWith(
      user,
      'project-id',
      'service-id',
    );
  });

  // Continue analysis when Loki is unavailable.
  it('should handle unavailable logs', async () => {
    const { service, logs } = setup();

    logs.findByService.mockRejectedValue(
      new BadGatewayException(),
    );

    const result = await service.analyzeService(
      user,
      'project-id',
      'service-id',
    );

    expect(result.analysis.evidence.logsReviewed)
      .toBeNull();

    expect(result.analysis.evidence.openIncidents)
      .toBe(1);
  });

  // Prevent unauthorized access to operational data.
  it('should reject inaccessible services', async () => {
    const {
      service,
      monitoring,
      incidents,
      logs,
      provider,
    } = setup();

    const analyze = vi.spyOn(provider, 'analyze');

    monitoring.getServiceMonitoring.mockRejectedValue(
      new NotFoundException(),
    );

    await expect(
      service.analyzeService(
        user,
        'project-id',
        'service-id',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(analyze).not.toHaveBeenCalled();
    expect(incidents.findByService).not.toHaveBeenCalled();
    expect(logs.findByService).not.toHaveBeenCalled();
  });

  it('should track executed tools', async () => {
    const { service } = setup();

    const result = await service.analyzeService(
      user,
      'project-id',
      'service-id',
    );

    expect(result.toolExecutions).toEqual({
      getRecentIncidents: {
        status: 'completed',
        records: 1,
      },
      getRecentLogs: {
        status: 'completed',
        records: 1,
      },
    });
  });

  it('should distinguish empty results from unavailable logs', async () => {
    const { service, incidents, logs } = setup();

    incidents.findByService.mockResolvedValue([]);
    logs.findByService.mockRejectedValue(
      new BadGatewayException(),
    );

    const result = await service.analyzeService(
      user,
      'project-id',
      'service-id',
    );

    expect(result.toolExecutions).toEqual({
      getRecentIncidents: {
        status: 'completed',
        records: 0,
      },
      getRecentLogs: {
        status: 'unavailable',
      },
    });
  });

  it('should track unused tools', async () => {
    const { service, provider } = setup();

    vi.spyOn(provider, 'analyze').mockResolvedValue({
      summary: 'Service analysis.',
      recommendations: [],
      evidence: {
        incidentsReviewed: 0,
        openIncidents: 0,
        logsReviewed: null,
        failedChecksInLogs: null,
      },
    });

    const result = await service.analyzeService(
      user,
      'project-id',
      'service-id',
    );

    expect(result.toolExecutions).toEqual({
      getRecentIncidents: {
        status: 'not_called',
      },
      getRecentLogs: {
        status: 'not_called',
      },
    });
  });

});