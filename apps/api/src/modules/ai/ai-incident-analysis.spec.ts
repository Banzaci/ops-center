
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  BadGatewayException,
  NotFoundException,
} from '@nestjs/common';

import { AiService } from './ai.service.js';

import type { AiProvider } from './providers/ai.provider.js';
import type { MonitoringService } from '../monitoring/monitoring.service.js';
import type { IncidentsService } from '../incidents/incidents.service.js';
import type { LogsService } from '../logs/logs.service.js';

describe('Automatic incident analysis', () => {
  const incidentId = '9b372a81-7fce-4d64-b822-df0bfe040904';
  const serviceId = 'eb61aeea-297c-43fe-87d6-7f7ad86a0e3c';
  const projectId = 'project-1';

  const monitoring = {
    getServiceMonitoringForIncident: vi.fn(),
  };

  const incidents = {
    findAnalysisTarget: vi.fn(),
    findForIncidentAnalysis: vi.fn(),
  };

  const logs = {
    findForIncidentAnalysis: vi.fn(),
  };

  const provider = {
    name: 'mock',
    analyze: vi.fn<AiProvider['analyze']>(),
  };

  let service: AiService;

  beforeEach(() => {
    vi.resetAllMocks();

    incidents.findAnalysisTarget.mockResolvedValue({
      id: incidentId,
      serviceId,
      service: { projectId },
    });

    monitoring.getServiceMonitoringForIncident
      .mockResolvedValue({
        serviceId,
        monitoringEnabled: true,
        successRate: 94,
        averageDurationMs: 1745,
        totalChecks: 50,
        failedChecks: 3,
        history: [{ status: 'TIMEOUT' }],
      });

    incidents.findForIncidentAnalysis.mockResolvedValue([]);
    logs.findForIncidentAnalysis.mockResolvedValue([]);

    provider.analyze.mockImplementation(
      async (_context, tools) => {
        await tools.getRecentIncidents();
        await tools.getRecentLogs();

        return {
          summary: 'Service timeout',
          recommendations: ['Investigate timeout'],
          evidence: {
            incidentsReviewed: 0,
            openIncidents: 0,
            logsReviewed: 0,
            failedChecksInLogs: 0,
          },
        };
      },
    );

    service = new AiService(
      monitoring as unknown as MonitoringService,
      incidents as unknown as IncidentsService,
      logs as unknown as LogsService,
      provider,
    );
  });

  // Verify that automatic analysis completes.
  it('should analyze an incident automatically', async () => {
    const result = await service.analyzeIncident(
      incidentId,
      serviceId,
    );

    expect(provider.analyze).toHaveBeenCalledTimes(1);

    expect(result.provider).toBe('mock');
    expect(result.context.status).toBe('TIMEOUT');
    expect(result.analysis.summary).toBe('Service timeout');
  });

  // Restrict evidence retrieval to the verified target.
  it('should retrieve evidence for the verified service', async () => {
    await service.analyzeIncident(incidentId, serviceId);

    expect(incidents.findAnalysisTarget)
      .toHaveBeenCalledWith(incidentId, serviceId);

    expect(monitoring.getServiceMonitoringForIncident)
      .toHaveBeenCalledWith(projectId, serviceId);

    expect(incidents.findForIncidentAnalysis)
      .toHaveBeenCalledWith(projectId, serviceId);

    expect(logs.findForIncidentAnalysis)
      .toHaveBeenCalledWith(serviceId);
  });

  // Never analyze an unverified incident.
  it('should reject an unknown or mismatched incident', async () => {
    incidents.findAnalysisTarget.mockResolvedValue(null);

    await expect(
      service.analyzeIncident(incidentId, serviceId),
    ).rejects.toThrow(NotFoundException);

    expect(monitoring.getServiceMonitoringForIncident)
      .not.toHaveBeenCalled();

    expect(provider.analyze).not.toHaveBeenCalled();

    expect(incidents.findForIncidentAnalysis)
      .not.toHaveBeenCalled();

    expect(logs.findForIncidentAnalysis)
      .not.toHaveBeenCalled();
  });

  // Allow analysis to continue when Loki is unavailable.
  it('should continue when logs are unavailable', async () => {
    logs.findForIncidentAnalysis.mockRejectedValue(
      new BadGatewayException('Loki unavailable'),
    );

    const result = await service.analyzeIncident(
      incidentId,
      serviceId,
    );

    expect(result.toolExecutions.getRecentLogs).toEqual({
      status: 'unavailable',
    });

    expect(result.analysis.summary).toBe('Service timeout');
  });
});
