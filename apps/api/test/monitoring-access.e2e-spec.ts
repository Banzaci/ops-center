import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { MonitoringService } from '../src/modules/monitoring/monitoring.service.js';
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { MonitoringRepository } from '../src/modules/monitoring/monitoring.repository.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/config/app.config.js';
import { PrismaService } from '../src/infrastructure/database/prisma.service.js';
import {
  UserRole,
  ServiceType,
  HealthCheckStatus,
} from '../src/infrastructure/database/generated/prisma/enums.js';
import { createAuthenticatedTestUser } from './helpers/auth.helper.js';

describe('Monitoring access (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const projectId = randomUUID();
  const serviceId = randomUUID();
  const userIds: string[] = [];

  let ownerToken: string;
  let outsiderToken: string;
  let workerToken: string;
  let adminToken: string;

  const endpoint =
    `/v1/projects/${projectId}/services/${serviceId}/monitoring`;

  // Prepare isolated users, project and monitoring results.
  beforeAll(async () => {
    const databaseUrl = new URL(process.env.DATABASE_URL ?? '');

    if (
      process.env.NODE_ENV !== 'test' ||
      databaseUrl.hostname !== '127.0.0.1' ||
      databaseUrl.port !== '5436' ||
      databaseUrl.pathname !== '/ops_center_test'
    ) {
      throw new Error('Local test database is required');
    }

    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();

    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);

    const owner = await createAuthenticatedTestUser(
      app, prisma, UserRole.OWNER,
    );
    userIds.push(owner.userId);

    const outsider = await createAuthenticatedTestUser(
      app, prisma, UserRole.OWNER,
    );
    userIds.push(outsider.userId);

    const worker = await createAuthenticatedTestUser(
      app, prisma, UserRole.WORKER,
    );
    userIds.push(worker.userId);

    const admin = await createAuthenticatedTestUser(
      app, prisma, UserRole.ADMIN,
    );
    userIds.push(admin.userId);

    ownerToken = owner.token;
    outsiderToken = outsider.token;
    workerToken = worker.token;
    adminToken = admin.token;

    await prisma.project.create({
      data: {
        id: projectId,
        name: 'Monitoring access test',
        ownerId: owner.userId,
      },
    });

    await prisma.projectMembership.create({
      data: {
        projectId,
        userId: worker.userId,
      },
    });

    await prisma.service.create({
      data: {
        id: serviceId,
        projectId,
        name: 'Test API',
        type: ServiceType.HTTP,
        monitoringEnabled: true,
        healthCheckUrl: 'https://example.com',
      },
    });

    await prisma.healthCheckResult.create({
      data: {
        serviceId,
        status: HealthCheckStatus.SUCCESS,
        statusCode: 200,
        expectedStatusCode: 200,
        durationMs: 150,
        checkedAt: new Date(),
      },
    });
  });

  // Remove only records created by this test.
  afterAll(async () => {
    try {
      if (prisma) {
        await prisma.outboxEvent.deleteMany({
          where: {
            payload: {
              path: ['serviceId'],
              equals: serviceId,
            },
          },
        });

        await prisma.service.deleteMany({
          where: { id: serviceId },
        });

        await prisma.projectMembership.deleteMany({
          where: { projectId },
        });

        await prisma.project.deleteMany({
          where: { id: projectId },
        });

        await prisma.user.deleteMany({
          where: { id: { in: userIds } },
        });
      }
    } finally {
      await app?.close();
    }
  });

  it('should reject unauthenticated requests', async () => {
    await request(app.getHttpServer())
      .get(endpoint)
      .expect(401);
  });

  it('should allow the project owner', async () => {
    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200)
      .expect(({ body }) => {
        if (
          body.status !== 'SUCCESS' ||
          body.successRate !== 100 ||
          body.averageDurationMs !== 150 ||
          body.totalChecks !== 1
        ) {
          throw new Error('Invalid monitoring statistics');
        }
      });
  });

  it('should reject another project owner', async () => {
    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .expect(404);
  });

  it('should allow an assigned worker', async () => {
    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${workerToken}`)
      .expect(200);
  });

  it('should allow an administrator', async () => {
    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('should reject mismatched project identifiers', async () => {
    await request(app.getHttpServer())
      .get(
        `/v1/projects/${randomUUID()}/services/${serviceId}/monitoring`,
      )
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(404);
  });
  // Verify the complete incident lifecycle.
  it('should open, update and resolve an incident', async () => {
    const repository = app.get(MonitoringRepository);
    const start = Date.now();

    const result = {
      serviceId,
      status: HealthCheckStatus.TIMEOUT,
      statusCode: null,
      expectedStatusCode: 200,
      durationMs: 5000,
    };

    await repository.createResult({
      ...result,
      checkedAt: new Date(start + 1000),
    });

    await repository.createResult({
      ...result,
      checkedAt: new Date(start + 2000),
    });

    const incidents = await prisma.incident.findMany({
      where: { serviceId },
    });

    expect(incidents).toHaveLength(1);
    expect(incidents[0].failureCount).toBe(2);
    expect(incidents[0].resolvedAt).toBeNull();

    // Repeated failures must produce only one unpublished event.
    const events = await prisma.outboxEvent.findMany({
      where: {
        payload: {
          path: ['serviceId'],
          equals: serviceId,
        },
      },
    });

    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      type: 'INCIDENT_OPENED',
      publishedAt: null,
      payload: {
        incidentId: incidents[0].id,
        serviceId,
      },
    });

    await repository.createResult({
      ...result,
      status: HealthCheckStatus.SUCCESS,
      statusCode: 200,
      durationMs: 150,
      checkedAt: new Date(start + 3000),
    });

    const resolved = await prisma.incident.findUniqueOrThrow({
      where: { id: incidents[0].id },
    });

    expect(resolved.resolvedAt).not.toBeNull();
  });

  // Verify incident API access permissions.
  it('should allow the project owner to read incidents', async () => {
    await request(app.getHttpServer())
      .get(`/v1/projects/${projectId}/incidents`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
  });
  it('should roll back the incident when outbox persistence fails', async () => {
    const repository = app.get(MonitoringRepository);
    const rollbackServiceId = randomUUID();

    const constraint = `outbox_test_${rollbackServiceId.replaceAll('-', '')}`;

    await prisma.service.create({
      data: {
        id: rollbackServiceId,
        projectId,
        name: 'Outbox rollback test',
        type: ServiceType.HTTP,
        monitoringEnabled: true,
        healthCheckUrl: 'https://example.com',
      },
    });

    try {
      // Force outbox persistence to fail for this test service.
      await prisma.$executeRawUnsafe(`
        ALTER TABLE outbox_events
        ADD CONSTRAINT "${constraint}"
        CHECK (
          payload ->> 'serviceId'
          IS DISTINCT FROM '${rollbackServiceId}'
        ) NOT VALID
      `);

      await expect(
        repository.createResult({
          serviceId: rollbackServiceId,
          status: HealthCheckStatus.TIMEOUT,
          statusCode: null,
          expectedStatusCode: 200,
          durationMs: 5000,
          checkedAt: new Date(),
        }),
      ).rejects.toThrow();

      // The entire transaction must be rolled back.
      expect(
        await prisma.incident.count({
          where: { serviceId: rollbackServiceId },
        }),
      ).toBe(0);

      expect(
        await prisma.healthCheckResult.count({
          where: { serviceId: rollbackServiceId },
        }),
      ).toBe(0);

      expect(
        await prisma.outboxEvent.count({
          where: {
            payload: {
              path: ['serviceId'],
              equals: rollbackServiceId,
            },
          },
        }),
      ).toBe(0);
    } finally {
      await prisma.$executeRawUnsafe(`
        ALTER TABLE outbox_events
        DROP CONSTRAINT IF EXISTS "${constraint}"
      `);

      await prisma.service.delete({
        where: { id: rollbackServiceId },
      });
    }
  });

  it('should reject unauthorized incident access', async () => {
    await request(app.getHttpServer())
      .get(`/v1/projects/${projectId}/incidents`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .expect(404);
  });


  // Verify HTTP access to stored incident analyses.
  it('should enforce incident analysis access permissions', async () => {
    const incident = await prisma.incident.create({
      data: {
        serviceId,
        initialStatus: HealthCheckStatus.TIMEOUT,
        lastStatus: HealthCheckStatus.TIMEOUT,
        failureCount: 1,
        openedAt: new Date(),
        lastFailureAt: new Date(),
        resolvedAt: new Date(),
      },
    });

    const analysisEndpoint =
      `/v1/projects/${projectId}/incidents/${incident.id}/analysis`;

    try {
      // An incident may exist without an analysis.
      await request(app.getHttpServer())
        .get(analysisEndpoint)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200)
        .expect({
          incidentId: incident.id,
          analysis: null,
        });

      // Store a report without calling the AI provider.
      const report = {
        provider: 'mock',
        context: {
          serviceId,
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
            openIncidents: 0,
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

      await prisma.incidentAnalysis.create({
        data: {
          incidentId: incident.id,
          report,
        },
      });

      // Reject unauthenticated requests.
      await request(app.getHttpServer())
        .get(analysisEndpoint)
        .expect(401);

      // Allow authorized users.
      for (const token of [
        ownerToken,
        workerToken,
        adminToken,
      ]) {
        await request(app.getHttpServer())
          .get(analysisEndpoint)
          .set('Authorization', `Bearer ${token}`)
          .expect(200)
          .expect(({ body }) => {
            expect(body.incidentId).toBe(incident.id);
            expect(body.analysis.report).toEqual(report);
          });
      }

      // Reject unauthorized users.
      await request(app.getHttpServer())
        .get(analysisEndpoint)
        .set('Authorization', `Bearer ${outsiderToken}`)
        .expect(404);

      // Reject mismatched project identifiers.
      await request(app.getHttpServer())
        .get(
          `/v1/projects/${randomUUID()}/incidents/${incident.id}/analysis`,
        )
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(404);
    } finally {
      // Remove only the incident created by this test.
      await prisma.incident.delete({
        where: { id: incident.id },
      });
    }
  });

  async function createRecoveryFixture(resolved = false) {
    return prisma.incident.create({
      data: {
        serviceId,
        initialStatus: HealthCheckStatus.TIMEOUT,
        lastStatus: HealthCheckStatus.TIMEOUT,
        failureCount: 1,
        openedAt: new Date(),
        lastFailureAt: new Date(),
        resolvedAt: resolved ? new Date() : null,
        recoveryAction: {
          create: {
            type: 'RECHECK_SERVICE',
            reason: 'Verify service health',
          },
        },
      },
    });
  }

  it('should enforce recovery approval permissions', async () => {
    const incident = await createRecoveryFixture();

    const endpoint =
      `/v1/projects/${projectId}/incidents/${incident.id}/recovery`;

    try {
      await request(app.getHttpServer())
        .post(`${endpoint}/approve`)
        .expect(401);

      await request(app.getHttpServer())
        .post(`${endpoint}/approve`)
        .set('Authorization', `Bearer ${workerToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .post(`${endpoint}/approve`)
        .set('Authorization', `Bearer ${outsiderToken}`)
        .expect(404);

      await request(app.getHttpServer())
        .post(`${endpoint}/approve`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      const action = await prisma.recoveryAction.findUniqueOrThrow({
        where: { incidentId: incident.id },
      });

      expect(action.status).toBe('APPROVED');
      expect(action.decidedById).not.toBeNull();
      expect(action.decidedAt).not.toBeNull();

      // Prevent a second decision.
      await request(app.getHttpServer())
        .post(`${endpoint}/reject`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(409);
    } finally {
      await prisma.incident.delete({
        where: { id: incident.id },
      });
    }
  });

  it('should allow rejection of a recovery action', async () => {
    const incident = await createRecoveryFixture();

    try {
      await request(app.getHttpServer())
        .post(
          `/v1/projects/${projectId}/incidents/${incident.id}/recovery/reject`,
        )
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const action = await prisma.recoveryAction.findUniqueOrThrow({
        where: { incidentId: incident.id },
      });

      expect(action.status).toBe('REJECTED');
    } finally {
      await prisma.incident.delete({
        where: { id: incident.id },
      });
    }
  });

  it('should reject approval for resolved incidents', async () => {
    const incident = await createRecoveryFixture(true);

    try {
      await request(app.getHttpServer())
        .post(
          `/v1/projects/${projectId}/incidents/${incident.id}/recovery/approve`,
        )
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(409);

      const action = await prisma.recoveryAction.findUniqueOrThrow({
        where: { incidentId: incident.id },
      });

      expect(action.status).toBe('PENDING');
    } finally {
      await prisma.incident.delete({
        where: { id: incident.id },
      });
    }
  });
  it('should execute an approved recovery action only once', async () => {
    const incident = await createRecoveryFixture();

    const endpoint =
      `/v1/projects/${projectId}/incidents/${incident.id}/recovery`;

    const monitoring = app.get(MonitoringService);

    const healthCheck = vi
      .spyOn(monitoring, 'runHealthCheck')
      .mockImplementation(async (id) => {
        return prisma.healthCheckResult.create({
          data: {
            serviceId: id,
            status: HealthCheckStatus.TIMEOUT,
            statusCode: null,
            expectedStatusCode: 200,
            durationMs: 5000,
            checkedAt: new Date(),
          },
        });
      });

    try {
      // Reject execution before approval.
      await request(app.getHttpServer())
        .post(`${endpoint}/execute`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(409);

      // Approve the action.
      await request(app.getHttpServer())
        .post(`${endpoint}/approve`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      // Reject unauthorized execution.
      await request(app.getHttpServer())
        .post(`${endpoint}/execute`)
        .set('Authorization', `Bearer ${outsiderToken}`)
        .expect(404);

      // Execute the approved action.
      await request(app.getHttpServer())
        .post(`${endpoint}/execute`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      const action = await prisma.recoveryAction.findUniqueOrThrow({
        where: { incidentId: incident.id },
      });

      expect(action.status).toBe('SUCCEEDED');
      expect(action.resultStatus).toBe('TIMEOUT');
      expect(action.finishedAt).not.toBeNull();

      // Prevent duplicate execution.
      await request(app.getHttpServer())
        .post(`${endpoint}/execute`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(409);

      expect(healthCheck).toHaveBeenCalledTimes(1);
    } finally {
      healthCheck.mockRestore();

      await prisma.incident.delete({
        where: { id: incident.id },
      });
    }
  });
  it('should enforce recovery action read permissions', async () => {
    const incident = await createRecoveryFixture();

    const endpoint =
      `/v1/projects/${projectId}/incidents/${incident.id}/recovery`;

    try {
      await request(app.getHttpServer())
        .get(endpoint)
        .expect(401);

      for (const { token, canManage } of [
        { token: ownerToken, canManage: true },
        { token: workerToken, canManage: false },
        { token: adminToken, canManage: true },
      ]) {
        await request(app.getHttpServer())
          .get(endpoint)
          .set('Authorization', `Bearer ${token}`)
          .expect(200)
          .expect(({ body }) => {
            expect(body.incidentId).toBe(incident.id);
            expect(body.canManage).toBe(canManage);

            expect(body.recoveryAction).toMatchObject({
              incidentId: incident.id,
              type: 'RECHECK_SERVICE',
              status: 'PENDING',
            });
          });
      }

      await request(app.getHttpServer())
        .get(endpoint)
        .set('Authorization', `Bearer ${outsiderToken}`)
        .expect(404);

      await request(app.getHttpServer())
        .get(
          `/v1/projects/${randomUUID()}/incidents/${incident.id}/recovery`,
        )
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(404);

      // An incident may exist without a recovery action.
      await prisma.recoveryAction.delete({
        where: { incidentId: incident.id },
      });

      await request(app.getHttpServer())
        .get(endpoint)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200)
        .expect({
          incidentId: incident.id,
          recoveryAction: null,
          canManage: true,
        });
    } finally {
      await prisma.incident.delete({
        where: { id: incident.id },
      });
    }
  });
});