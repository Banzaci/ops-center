import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AiAnalysisRepository } from '../src/modules/ai/ai-analysis.repository.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/infrastructure/database/prisma.service.js';
import { NotFoundException } from '@nestjs/common';
import { IncidentsService } from '../src/modules/incidents/incidents.service.js';
import {
  HealthCheckStatus,
  ServiceType,
  UserRole,
} from '../src/infrastructure/database/generated/prisma/enums.js';

import { MonitoringService } from '../src/modules/monitoring/monitoring.service.js';
import { MonitoringRepository } from '../src/modules/monitoring/monitoring.repository.js';
import { HttpCheckExecutor } from '../src/modules/monitoring/executors/http-check.executor.js';

describe('Monitoring integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let monitoring: MonitoringService;
  let repository: MonitoringRepository;

  const executor = {
    execute: vi.fn(),
  };

  // Use the real database but replace external HTTP requests.
  beforeAll(async () => {
    const databaseUrl = new URL(process.env.DATABASE_URL ?? '');

    if (
      databaseUrl.hostname !== '127.0.0.1' ||
      databaseUrl.port !== '5436' ||
      databaseUrl.pathname !== '/ops_center_test'
    ) {
      throw new Error('A dedicated test database is required');
    }

    const module = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(HttpCheckExecutor)
      .useValue(executor)
      .compile();

    app = module.createNestApplication();
    await app.init();

    prisma = app.get(PrismaService);
    monitoring = app.get(MonitoringService);
    repository = app.get(MonitoringRepository);
  });

  // Release database connections after testing.
  afterAll(async () => {
    await app?.close();
  });

  // Verify execution, persistence, history and disabled monitoring.
  it('should execute and persist health checks', async () => {
    const user = await prisma.user.create({
      data: {
        email: `monitoring-${randomUUID()}@example.com`,
        passwordHash: 'test-hash',
        emailVerified: true,
      },
    });

    let projectId: string | undefined;

    try {
      const project = await prisma.project.create({
        data: {
          name: 'Monitoring test project',
          ownerId: user.id,
        },
      });

      projectId = project.id;

      const service = await prisma.service.create({
        data: {
          name: 'Backend API',
          projectId: project.id,
          type: ServiceType.HTTP,
          healthCheckUrl: 'https://example.com/health',
          monitoringEnabled: true,
          timeoutMs: 5000,
          expectedStatusCode: 200,
        },
      });

      const success = {
        status: HealthCheckStatus.SUCCESS,
        statusCode: 200,
        expectedStatusCode: 200,
        durationMs: 120,
        checkedAt: new Date('2026-12-04T10:00:00Z'),
      };

      const timeout = {
        status: HealthCheckStatus.TIMEOUT,
        statusCode: null,
        expectedStatusCode: 200,
        durationMs: 5000,
        checkedAt: new Date('2026-12-04T10:01:00Z'),
      };

      executor.execute
        .mockResolvedValueOnce(success)
        .mockResolvedValueOnce(timeout);

      // Execute two health checks.
      const first = await monitoring.runHealthCheck(service.id);
      const second = await monitoring.runHealthCheck(service.id);

      expect(first).toMatchObject(success);
      expect(second).toMatchObject(timeout);

      // Verify the stored results.
      expect(
        await prisma.healthCheckResult.count({
          where: { serviceId: service.id },
        }),
      ).toBe(2);

      // Verify that the latest result is returned first.
      expect(
        await repository.findLatestResult(service.id),
      ).toMatchObject(timeout);

      const history =
        await repository.findRecentResults(service.id);

      expect(history).toHaveLength(2);
      expect(history[0]).toMatchObject(timeout);
      expect(history[1]).toMatchObject(success);

      const incident = await prisma.incident.findFirstOrThrow({
        where: {
          serviceId: service.id,
          resolvedAt: null,
        },
      });

      const analysisRepository = new AiAnalysisRepository(prisma);

      const report: Parameters<AiAnalysisRepository['save']>[1] = {
        provider: 'mock',
        context: {
          serviceId: service.id,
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
            incidentsReviewed: 1,
            openIncidents: 1,
            logsReviewed: 0,
            failedChecksInLogs: 0,
          },
        },
        toolExecutions: {
          getRecentIncidents: { status: 'not_called' },
          getRecentLogs: { status: 'not_called' },
        },
        analyzedAt: new Date().toISOString(),
      };
      const incidentsService = app.get(IncidentsService);

      const owner = {
        id: user.id,
        role: UserRole.OWNER,
      };

      // An incident can exist without an AI report.
      expect(
        await incidentsService.findIncidentAnalysis(
          owner,
          project.id,
          incident.id,
        ),
      ).toEqual({
        incidentId: incident.id,
        analysis: null,
      });
      // Persist the initial report.
      await analysisRepository.save(incident.id, report);

      const updatedReport = {
        ...report,
        analysis: {
          ...report.analysis,
          summary: 'Updated timeout analysis',
        },
      };

      // Save another report for the same incident.
      await analysisRepository.save(incident.id, updatedReport);

      const analyses = await prisma.incidentAnalysis.findMany({
        where: { incidentId: incident.id },
      });

      // Verify that the existing report was updated.
      expect(analyses).toHaveLength(1);
      expect(analyses[0]?.report).toEqual(updatedReport);

      // The project owner can retrieve the report.
      const savedAnalysis =
        await incidentsService.findIncidentAnalysis(
          owner,
          project.id,
          incident.id,
        );

      expect(savedAnalysis.analysis?.report).toEqual(updatedReport);

      // Another owner cannot access the report.
      await expect(
        incidentsService.findIncidentAnalysis(
          {
            id: randomUUID(),
            role: UserRole.OWNER,
          },
          project.id,
          incident.id,
        ),
      ).rejects.toThrow(NotFoundException);

      // An incorrect project ID must be rejected.
      await expect(
        incidentsService.findIncidentAnalysis(
          owner,
          randomUUID(),
          incident.id,
        ),
      ).rejects.toThrow(NotFoundException);

      // Prevent further checks when monitoring is disabled.
      await prisma.service.update({
        where: { id: service.id },
        data: { monitoringEnabled: false },
      });

      expect(
        await monitoring.runHealthCheck(service.id),
      ).toBeNull();

      expect(executor.execute).toHaveBeenCalledTimes(2);

      expect(
        await prisma.healthCheckResult.count({
          where: { serviceId: service.id },
        }),
      ).toBe(2);
    } finally {
      if (projectId) {
        await prisma.service.deleteMany({
          where: { projectId },
        });

        await prisma.project.delete({
          where: { id: projectId },
        });
      }

      await prisma.user.delete({
        where: { id: user.id },
      });
    }
  });
});