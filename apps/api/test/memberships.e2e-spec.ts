import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/config/app.config.js';
import { PrismaService } from '../src/infrastructure/database/prisma.service.js';
import { UserRole } from '../src/infrastructure/database/generated/prisma/enums.js';
import { createAuthenticatedTestUser } from './helpers/auth.helper.js';

type TestUser = Awaited<
  ReturnType<typeof createAuthenticatedTestUser>
>;

describe('Memberships E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  let owner: TestUser;
  let otherOwner: TestUser;
  let admin: TestUser;
  let worker: TestUser;

  let projectId: string;
  let foreignProjectId: string;

  const userIds: string[] = [];

  // Create and track isolated test identities.
  async function createUser(role: UserRole) {
    const user = await createAuthenticatedTestUser(
      app,
      prisma,
      role,
    );

    userIds.push(user.userId);

    return user;
  }

  // Initialize the application and test fixtures.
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

    const project = await prisma.project.create({
      data: {
        name: `E2E-${randomUUID()}`,
        ownerId: owner.userId,
      },
    });

    const foreignProject = await prisma.project.create({
      data: {
        name: `E2E-${randomUUID()}`,
        ownerId: otherOwner.userId,
      },
    });

    projectId = project.id;
    foreignProjectId = foreignProject.id;
  });

  // Remove test fixtures before closing database connections.
  afterAll(async () => {
    try {
      if (prisma) {
        await prisma.project.deleteMany({
          where: {
            ownerId: { in: userIds },
          },
        });

        await prisma.user.deleteMany({
          where: {
            id: { in: userIds },
          },
        });
      }
    } finally {
      await app?.close();
    }
  });

  // Verify assignment, idempotency and access revocation.
  it('should manage the complete membership lifecycle', async () => {
    const endpoint = `/v1/projects/${projectId}/members`;
    const authorization = `Bearer ${owner.token}`;

    await request(app.getHttpServer())
      .get(`/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${worker.token}`)
      .expect(404);

    // Assign the same worker twice.
    for (let i = 0; i < 2; i++) {
      await request(app.getHttpServer())
        .post(endpoint)
        .set('Authorization', authorization)
        .send({ userId: worker.userId })
        .expect(204);
    }

    expect(
      await prisma.projectMembership.count({
        where: {
          projectId,
          userId: worker.userId,
        },
      }),
    ).toBe(1);

    const response = await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', authorization)
      .expect(200);

    expect(response.body).toEqual([
      expect.objectContaining({
        userId: worker.userId,
      }),
    ]);

    expect(response.body[0].user).not.toHaveProperty(
      'passwordHash',
    );

    await request(app.getHttpServer())
      .get(`/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${worker.token}`)
      .expect(200);

    // Remove the same membership twice.
    for (let i = 0; i < 2; i++) {
      await request(app.getHttpServer())
        .delete(`${endpoint}/${worker.userId}`)
        .set('Authorization', authorization)
        .expect(204);
    }

    expect(
      await prisma.projectMembership.count({
        where: {
          projectId,
          userId: worker.userId,
        },
      }),
    ).toBe(0);

    await request(app.getHttpServer())
      .get(`/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${worker.token}`)
      .expect(404);
  });

  // Prevent membership management across owners.
  it('should reject cross-tenant membership operations', async () => {
    const endpoint = `/v1/projects/${foreignProjectId}/members`;
    const authorization = `Bearer ${owner.token}`;

    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', authorization)
      .expect(404);

    await request(app.getHttpServer())
      .post(endpoint)
      .set('Authorization', authorization)
      .send({ userId: worker.userId })
      .expect(404);

    await request(app.getHttpServer())
      .delete(`${endpoint}/${worker.userId}`)
      .set('Authorization', authorization)
      .expect(404);

    expect(
      await prisma.projectMembership.count({
        where: {
          projectId: foreignProjectId,
          userId: worker.userId,
        },
      }),
    ).toBe(0);
  });

  // Allow administrators to manage memberships across projects.
  it('should allow ADMIN to manage memberships', async () => {
    const endpoint = `/v1/projects/${foreignProjectId}/members`;
    const authorization = `Bearer ${admin.token}`;

    await request(app.getHttpServer())
      .post(endpoint)
      .set('Authorization', authorization)
      .send({ userId: worker.userId })
      .expect(204);

    const response = await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', authorization)
      .expect(200);

    expect(response.body).toEqual([
      expect.objectContaining({
        userId: worker.userId,
      }),
    ]);

    await request(app.getHttpServer())
      .delete(`${endpoint}/${worker.userId}`)
      .set('Authorization', authorization)
      .expect(204);
  });

  // Prevent workers from managing project memberships.
  it('should reject WORKER membership management', async () => {
    const endpoint = `/v1/projects/${projectId}/members`;
    const authorization = `Bearer ${worker.token}`;

    await prisma.projectMembership.create({
      data: {
        projectId,
        userId: worker.userId,
      },
    });

    try {
      await request(app.getHttpServer())
        .get(endpoint)
        .set('Authorization', authorization)
        .expect(403);

      await request(app.getHttpServer())
        .post(endpoint)
        .set('Authorization', authorization)
        .send({ userId: worker.userId })
        .expect(403);

      await request(app.getHttpServer())
        .delete(`${endpoint}/${worker.userId}`)
        .set('Authorization', authorization)
        .expect(403);
    } finally {
      await prisma.projectMembership.deleteMany({
        where: {
          projectId,
          userId: worker.userId,
        },
      });
    }
  });

  // Reject users who are not eligible workers.
  it('should reject missing users and non-worker roles', async () => {
    const endpoint = `/v1/projects/${projectId}/members`;

    for (const userId of [
      owner.userId,
      admin.userId,
      randomUUID(),
    ]) {
      await request(app.getHttpServer())
        .post(endpoint)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ userId })
        .expect(404);
    }
  });

  // Reject inactive, deleted and unverified workers.
  it.each([
    { isActive: false },
    { deleted: true },
    { emailVerified: false },
  ])('should reject ineligible workers: %j', async (data) => {
    const candidate = await createUser(UserRole.WORKER);

    await prisma.user.update({
      where: { id: candidate.userId },
      data,
    });

    await request(app.getHttpServer())
      .post(`/v1/projects/${projectId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ userId: candidate.userId })
      .expect(404);
  });

  // Reject invalid membership payloads.
  it.each([
    {},
    { userId: 'invalid' },
    { userId: randomUUID(), role: UserRole.ADMIN },
  ])('should reject invalid membership data: %j', async (payload) => {
    await request(app.getHttpServer())
      .post(`/v1/projects/${projectId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send(payload)
      .expect(400);
  });
});