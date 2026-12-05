import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import {
  afterAll,
  beforeAll,
  describe,
  it,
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

  it('should reject unauthorized incident access', async () => {
    await request(app.getHttpServer())
      .get(`/v1/projects/${projectId}/incidents`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .expect(404);
  });
});