import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/config/app.config.js';
import { PrismaService } from '../src/infrastructure/database/prisma.service.js';

let app: INestApplication;
let prisma: PrismaService;

beforeAll(async () => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = module.createNestApplication();
  configureApp(app);
  await app.init();

  prisma = module.get(PrismaService);
});

afterAll(async () => {
  await app.close();
});

it('should create and list project services', async () => {
  const project = await prisma.project.create({
    data: { name: `E2E-${randomUUID()}` },
  });

  const endpoint = `/v1/projects/${project.id}/services`;

  try {
    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send({ name: 'Backend API' })
      .expect(201);

    expect(response.body.projectId).toBe(project.id);

    await request(app.getHttpServer())
      .get(endpoint)
      .expect(200)
      .expect([response.body]);
  } finally {
    // Remove dependent records before deleting the parent project.
    await prisma.service.deleteMany({
      where: { projectId: project.id },
    });

    await prisma.project.delete({
      where: { id: project.id },
    });
  }
});

// Verify that foreign keys prevent orphaned services.
it('should reject registration for a missing project', async () => {
  await request(app.getHttpServer())
    .post(`/v1/projects/${randomUUID()}/services`)
    .send({ name: 'Backend API' })
    .expect(404);
});

// Distinguish missing projects from projects without services.
it('should reject listing services for a missing project', async () => {
  await request(app.getHttpServer())
    .get(`/v1/projects/${randomUUID()}/services`)
    .expect(404);
});

// Reject invalid project identifiers before accessing PostgreSQL.
it('should reject an invalid project UUID', async () => {
  await request(app.getHttpServer())
    .get('/v1/projects/invalid/services')
    .expect(400);
});

// Reject invalid payloads before attempting persistence.
it('should reject an empty service name', async () => {
  await request(app.getHttpServer())
    .post(`/v1/projects/${randomUUID()}/services`)
    .send({ name: '' })
    .expect(400);
});


// Verify persistence, validation and project isolation through HTTP.
it('should configure HTTP monitoring', async () => {
  const project = await prisma.project.create({
    data: { name: `E2E-${randomUUID()}` },
  });

  try {
    const service = await prisma.service.create({
      data: {
        name: 'Backend API',
        projectId: project.id,
      },
    });

    const endpoint =
      `/v1/projects/${project.id}/services/${service.id}/monitoring`;

    const config = {
      healthCheckUrl: 'https://example.com/health',
      intervalSeconds: 60,
      timeoutMs: 5000,
      expectedStatusCode: 200,
      monitoringEnabled: true,
    };

    await request(app.getHttpServer())
      .put(endpoint)
      .send(config)
      .expect(200);

    // Verify that the configuration was actually persisted.
    const updated = await prisma.service.findUnique({
      where: { id: service.id },
    });

    expect(updated).toMatchObject({
      ...config,
      type: 'HTTP',
    });

    // Reject invalid monitoring intervals.
    await request(app.getHttpServer())
      .put(endpoint)
      .send({ ...config, intervalSeconds: 0 })
      .expect(400);

    // Prevent updates through an unrelated project.
    await request(app.getHttpServer())
      .put(
        `/v1/projects/${randomUUID()}/services/${service.id}/monitoring`,
      )
      .send(config)
      .expect(404);
  } finally {
    // Respect foreign key constraints during fixture cleanup.
    await prisma.service.deleteMany({
      where: { projectId: project.id },
    });

    await prisma.project.delete({
      where: { id: project.id },
    });
  }
});