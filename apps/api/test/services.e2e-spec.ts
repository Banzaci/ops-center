import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/config/app.config.js';
import { PrismaService } from '../src/infrastructure/database/prisma.service.js';
import {
  UserRole,
  ServiceType,
} from '../src/infrastructure/database/generated/prisma/enums.js';
import { createAuthenticatedTestUser } from './helpers/auth.helper.js';

type TestUser = Awaited<
  ReturnType<typeof createAuthenticatedTestUser>
>;

describe('Services E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  let owner: TestUser;
  let otherOwner: TestUser;
  let admin: TestUser;
  let worker: TestUser;

  const userIds: string[] = [];

  const monitoringConfig = {
    healthCheckUrl: 'https://example.com/health',
    intervalSeconds: 60,
    timeoutMs: 5000,
    expectedStatusCode: 200,
    monitoringEnabled: true,
  };

  // Create and track an isolated test identity.
  async function createUser(role: UserRole) {
    const user = await createAuthenticatedTestUser(
      app,
      prisma,
      role,
    );

    userIds.push(user.userId);

    return user;
  }

  // Create a project belonging to a test user.
  function createProject(user: TestUser) {
    return prisma.project.create({
      data: {
        name: `E2E-${randomUUID()}`,
        ownerId: user.userId,
      },
    });
  }

  // Create a service belonging to a test project.
  function createService(projectId: string) {
    return prisma.service.create({
      data: {
        name: 'Backend API',
        projectId,
      },
    });
  }

  // Initialize the isolated test application.
  beforeAll(async () => {
    const databaseUrl = process.env.DATABASE_URL;

    if (
      !databaseUrl ||
      new URL(databaseUrl).pathname !== '/ops_center_test'
    ) {
      throw new Error('A dedicated test database is required');
    }

    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();
    configureApp(app);

    await app.init();

    prisma = app.get(PrismaService);

    owner = await createUser(UserRole.OWNER);
    otherOwner = await createUser(UserRole.OWNER);
    admin = await createUser(UserRole.ADMIN);
    worker = await createUser(UserRole.WORKER);
  });

  // Remove isolated test data in dependency order.
  afterAll(async () => {
    try {
      if (prisma) {
        const projectScope = {
          ownerId: { in: userIds },
        };

        await prisma.service.deleteMany({
          where: {
            project: { is: projectScope },
          },
        });

        await prisma.project.deleteMany({
          where: projectScope,
        });

        await prisma.user.deleteMany({
          where: { id: { in: userIds } },
        });
      }
    } finally {
      await app?.close();
    }
  });

  // Verify service registration and retrieval.
  it('should create and list project services', async () => {
    const project = await createProject(owner);
    const endpoint = `/v1/projects/${project.id}/services`;

    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send({ name: 'Backend API' })
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(201);

    expect(response.body.projectId).toBe(project.id);

    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200)
      .expect([response.body]);
  });

  // Prevent registration for missing projects.
  it('should reject registration for a missing project', async () => {
    await request(app.getHttpServer())
      .post(`/v1/projects/${randomUUID()}/services`)
      .send({ name: 'Backend API' })
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(404);
  });

  // Reject service listings for missing projects.
  it('should reject listing services for a missing project', async () => {
    await request(app.getHttpServer())
      .get(`/v1/projects/${randomUUID()}/services`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(404);
  });

  // Reject malformed project identifiers.
  it('should reject an invalid project UUID', async () => {
    await request(app.getHttpServer())
      .get('/v1/projects/invalid/services')
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(400);
  });

  // Reject invalid service names.
  it('should reject an empty service name', async () => {
    await request(app.getHttpServer())
      .post(`/v1/projects/${randomUUID()}/services`)
      .send({ name: '' })
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(400);
  });

  // Verify monitoring configuration and project isolation.
  it('should configure HTTP monitoring', async () => {
    const project = await createProject(owner);
    const service = await createService(project.id);

    const endpoint =
      `/v1/projects/${project.id}/services/${service.id}/monitoring`;

    await request(app.getHttpServer())
      .put(endpoint)
      .send(monitoringConfig)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);

    const updated = await prisma.service.findUnique({
      where: { id: service.id },
    });

    expect(updated).toMatchObject({
      ...monitoringConfig,
      type: ServiceType.HTTP,
    });

    await request(app.getHttpServer())
      .put(endpoint)
      .send({ ...monitoringConfig, intervalSeconds: 0 })
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(400);

    await request(app.getHttpServer())
      .put(
        `/v1/projects/${randomUUID()}/services/${service.id}/monitoring`,
      )
      .send(monitoringConfig)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(404);
  });

  // Prevent access to services belonging to another owner.
  it('should reject cross-tenant service access', async () => {
    const project = await createProject(otherOwner);
    const service = await createService(project.id);

    const endpoint = `/v1/projects/${project.id}/services`;

    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(404);

    await request(app.getHttpServer())
      .post(endpoint)
      .send({ name: 'Unauthorized Service' })
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(404);

    await request(app.getHttpServer())
      .put(`${endpoint}/${service.id}/monitoring`)
      .send(monitoringConfig)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(404);

    expect(
      await prisma.service.count({
        where: { projectId: project.id },
      }),
    ).toBe(1);

    expect(
      await prisma.service.findUnique({
        where: { id: service.id },
      }),
    ).toEqual(service);
  });

  // Prevent updates through a different owned project.
  it('should reject mismatched project and service identifiers', async () => {
    const ownProject = await createProject(owner);
    const foreignProject = await createProject(otherOwner);
    const service = await createService(foreignProject.id);

    await request(app.getHttpServer())
      .put(
        `/v1/projects/${ownProject.id}/services/${service.id}/monitoring`,
      )
      .send(monitoringConfig)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(404);
  });

  // Allow administrators to manage services across projects.
  it('should allow ADMIN to manage services', async () => {
    const project = await createProject(owner);
    const endpoint = `/v1/projects/${project.id}/services`;

    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send({ name: 'Admin Service' })
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(201);

    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200)
      .expect([response.body]);

    await request(app.getHttpServer())
      .put(`${endpoint}/${response.body.id}/monitoring`)
      .send(monitoringConfig)
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);
  });

  // Restrict workers to reading services in assigned projects.
  it('should restrict WORKER service access', async () => {
    const assigned = await createProject(owner);
    const unassigned = await createProject(owner);

    const service = await createService(assigned.id);

    await prisma.projectMembership.create({
      data: {
        projectId: assigned.id,
        userId: worker.userId,
      },
    });

    const endpoint = `/v1/projects/${assigned.id}/services`;

    const response = await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${worker.token}`)
      .expect(200);

    expect(response.body).toEqual([
      expect.objectContaining({
        id: service.id,
        projectId: assigned.id,
      }),
    ]);

    await request(app.getHttpServer())
      .get(`/v1/projects/${unassigned.id}/services`)
      .set('Authorization', `Bearer ${worker.token}`)
      .expect(404);

    await request(app.getHttpServer())
      .post(endpoint)
      .send({ name: 'Worker Service' })
      .set('Authorization', `Bearer ${worker.token}`)
      .expect(403);

    await request(app.getHttpServer())
      .put(`${endpoint}/${service.id}/monitoring`)
      .send(monitoringConfig)
      .set('Authorization', `Bearer ${worker.token}`)
      .expect(403);
  });
});