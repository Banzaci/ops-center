import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/config/app.config.js';
import { PrismaService } from '../src/infrastructure/database/prisma.service.js';
import { createAuthenticatedTestUser } from './helpers/auth.helper.js';

describe('Projects E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let userId: string;

  // Prevent tests from modifying the development database.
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
    ({ token, userId } = await createAuthenticatedTestUser(app, prisma));
  });

  // Remove the test identity before releasing database connections.
  afterAll(async () => {
    try {
      if (userId) {
        await prisma.user.deleteMany({
          where: { id: userId },
        });
      }
    } finally {
      await app?.close();
    }
  });

  // Protect projects with dependent services from accidental deletion.
  it('should reject deleting a project with services', async () => {
    const project = await prisma.project.create({
      data: { name: `E2E-${randomUUID()}` },
    });

    try {
      await prisma.service.create({
        data: {
          name: 'Backend API',
          projectId: project.id,
        },
      });

      await request(app.getHttpServer())
        .delete(`/v1/projects/${project.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(409);

      expect(
        await prisma.project.findUnique({
          where: { id: project.id },
        }),
      ).not.toBeNull();
    } finally {
      await prisma.service.deleteMany({
        where: { projectId: project.id },
      });

      await prisma.project.deleteMany({
        where: { id: project.id },
      });
    }
  });
  // Verify that persisted projects are exposed through the HTTP API.
  it('GET /v1/projects should return registered projects', async () => {
    const project = await prisma.project.create({
      data: { name: 'E2E Test Project' },
    });

    try {
      const response = await request(app.getHttpServer())
        .get('/v1/projects')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: project.id,
            name: project.name,
          }),
        ]),
      );
    } finally {
      // Remove only the fixture created by this test.
      await prisma.project.delete({
        where: { id: project.id },
      });
    }
  });

  // Verify that valid requests persist projects in the test database.
  it('POST /v1/projects should create a project', async () => {
    const name = `E2E-${randomUUID()}`;

    try {
      const response = await request(app.getHttpServer())
        .post('/v1/projects')
        .send({ name })
        .set('Authorization', `Bearer ${token}`)
        .expect(201);

      const project = await prisma.project.findUnique({
        where: { id: response.body.id },
      });

      expect(project?.name).toBe(name);
    } finally {
      // Remove only data belonging to this test.
      await prisma.project.deleteMany({
        where: { name },
      });
    }
  });

  // Reject invalid payloads before they reach the database.
  it.each([
    {},
    { name: '' },
    { name: '   ' },
    { name: 123 },
    { name: 'a'.repeat(151) },
    { name: 'Roominary', unknown: true },
  ])('should reject invalid project data: %j', async (payload) => {
    await request(app.getHttpServer())
      .post('/v1/projects')
      .send(payload)
      .set('Authorization', `Bearer ${token}`)
      .expect(400);
  });
  // Verify retrieval, modification and deletion against PostgreSQL.
  it('should retrieve, update and delete a project', async () => {
    const project = await prisma.project.create({
      data: { name: `E2E-${randomUUID()}` },
    });

    try {
      await request(app.getHttpServer())
        .get(`/v1/projects/${project.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      const response = await request(app.getHttpServer())
        .patch(`/v1/projects/${project.id}`)
        .send({ name: 'Updated Project' })
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.name).toBe('Updated Project');

      await request(app.getHttpServer())
        .delete(`/v1/projects/${project.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(204);

      await request(app.getHttpServer())
        .get(`/v1/projects/${project.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(404);
    } finally {
      // Remove remaining fixture data even if the test fails.
      await prisma.project.deleteMany({
        where: { id: project.id },
      });
    }
  });

  // Reject malformed identifiers before executing database queries.
  it('should reject an invalid UUID', async () => {
    await request(app.getHttpServer())
      .get('/v1/projects/invalid-id')
      .set('Authorization', `Bearer ${token}`)
      .expect(400);
  });

  // Verify that updating a missing record returns 404.
  it('should reject updating a missing project', async () => {
    await request(app.getHttpServer())
      .patch(`/v1/projects/${randomUUID()}`)
      .send({ name: 'Updated' })
      .set('Authorization', `Bearer ${token}`)
      .expect(404);
  });

  // Verify repeated deletion of a missing record is handled safely.
  it('should reject deleting a missing project', async () => {
    await request(app.getHttpServer())
      .delete(`/v1/projects/${randomUUID()}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(404);
  });
});