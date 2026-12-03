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

describe('Projects E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  let owner: TestUser;
  let otherOwner: TestUser;
  let admin: TestUser;
  let worker: TestUser;

  const userIds: string[] = [];
  const projectNames: string[] = [];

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

  // Generate a unique project name for safe cleanup.
  function createProjectName() {
    const name = `E2E-${randomUUID()}`;
    projectNames.push(name);

    return name;
  }

  // Create a project belonging to a test user.
  function createProject(user: TestUser) {
    return prisma.project.create({
      data: {
        name: createProjectName(),
        ownerId: user.userId,
      },
    });
  }

  // Initialize the application and isolated test identities.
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

  // Remove dependent records before deleting test identities.
  afterAll(async () => {
    try {
      if (prisma) {
        const projectScope = {
          OR: [
            { ownerId: { in: userIds } },
            { name: { in: projectNames } },
          ],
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

  // Protect projects containing registered services.
  it('should reject deleting a project with services', async () => {
    const project = await createProject(owner);

    await prisma.service.create({
      data: {
        name: 'Backend API',
        projectId: project.id,
      },
    });

    await request(app.getHttpServer())
      .delete(`/v1/projects/${project.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(409);

    expect(
      await prisma.project.findUnique({
        where: { id: project.id },
      }),
    ).not.toBeNull();
  });

  // Restrict project listings to the authenticated owner.
  it('should return only owned projects', async () => {
    const project = await createProject(owner);
    const foreignProject = await createProject(otherOwner);

    const response = await request(app.getHttpServer())
      .get('/v1/projects')
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);

    expect(response.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: project.id,
          name: project.name,
        }),
      ]),
    );

    expect(response.body).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: foreignProject.id,
        }),
      ]),
    );

    expect(
      response.body.every(
        (item: { ownerId: string }) =>
          item.ownerId === owner.userId,
      ),
    ).toBe(true);
  });

  // Assign ownership using the authenticated identity.
  it('should create an owned project', async () => {
    const name = createProjectName();

    const response = await request(app.getHttpServer())
      .post('/v1/projects')
      .send({ name })
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(201);

    const project = await prisma.project.findUnique({
      where: { id: response.body.id },
    });

    expect(project).toMatchObject({
      name,
      ownerId: owner.userId,
    });
  });

  // Reject invalid payloads and client-controlled ownership.
  it.each([
    {},
    { name: '' },
    { name: '   ' },
    { name: 123 },
    { name: 'a'.repeat(151) },
    { name: 'Roominary', unknown: true },
    { name: 'Roominary', ownerId: randomUUID() },
  ])('should reject invalid project data: %j', async (payload) => {
    await request(app.getHttpServer())
      .post('/v1/projects')
      .send(payload)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(400);
  });

  // Verify the complete lifecycle of an owned project.
  it('should retrieve, update and delete an owned project', async () => {
    const project = await createProject(owner);

    await request(app.getHttpServer())
      .get(`/v1/projects/${project.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);

    const response = await request(app.getHttpServer())
      .patch(`/v1/projects/${project.id}`)
      .send({ name: 'Updated Project' })
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);

    expect(response.body.name).toBe('Updated Project');

    await request(app.getHttpServer())
      .delete(`/v1/projects/${project.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(204);

    await request(app.getHttpServer())
      .get(`/v1/projects/${project.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(404);
  });

  // Prevent cross-tenant access and modifications.
  it('should reject access to another owners project', async () => {
    const project = await createProject(otherOwner);
    const endpoint = `/v1/projects/${project.id}`;

    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(404);

    await request(app.getHttpServer())
      .patch(endpoint)
      .send({ name: 'Unauthorized Update' })
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(404);

    await request(app.getHttpServer())
      .delete(endpoint)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(404);

    expect(
      await prisma.project.findUnique({
        where: { id: project.id },
      }),
    ).toMatchObject({
      name: project.name,
      ownerId: otherOwner.userId,
    });
  });

  // Allow administrators to access projects across owners.
  it('should allow ADMIN to access all projects', async () => {
    const first = await createProject(owner);
    const second = await createProject(otherOwner);

    const response = await request(app.getHttpServer())
      .get('/v1/projects')
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);

    expect(response.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: first.id }),
        expect.objectContaining({ id: second.id }),
      ]),
    );

    await request(app.getHttpServer())
      .get(`/v1/projects/${second.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/v1/projects/${second.id}`)
      .send({ name: 'Admin Update' })
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);
  });

  // Restrict workers to assigned projects and read-only access.
  it('should restrict WORKER to assigned projects', async () => {
    const assigned = await createProject(owner);
    const unassigned = await createProject(owner);

    await prisma.projectMembership.create({
      data: {
        projectId: assigned.id,
        userId: worker.userId,
      },
    });

    const response = await request(app.getHttpServer())
      .get('/v1/projects')
      .set('Authorization', `Bearer ${worker.token}`)
      .expect(200);

    expect(response.body).toEqual([
      expect.objectContaining({ id: assigned.id }),
    ]);

    await request(app.getHttpServer())
      .get(`/v1/projects/${assigned.id}`)
      .set('Authorization', `Bearer ${worker.token}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/v1/projects/${unassigned.id}`)
      .set('Authorization', `Bearer ${worker.token}`)
      .expect(404);

    await request(app.getHttpServer())
      .post('/v1/projects')
      .send({ name: createProjectName() })
      .set('Authorization', `Bearer ${worker.token}`)
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/v1/projects/${assigned.id}`)
      .send({ name: 'Worker Update' })
      .set('Authorization', `Bearer ${worker.token}`)
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/v1/projects/${assigned.id}`)
      .set('Authorization', `Bearer ${worker.token}`)
      .expect(403);
  });

  // Reject malformed project identifiers.
  it('should reject an invalid UUID', async () => {
    await request(app.getHttpServer())
      .get('/v1/projects/invalid-id')
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(400);
  });

  // Reject modifications to missing projects.
  it('should reject updating a missing project', async () => {
    await request(app.getHttpServer())
      .patch(`/v1/projects/${randomUUID()}`)
      .send({ name: 'Updated' })
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(404);
  });

  // Reject deletion of missing projects.
  it('should reject deleting a missing project', async () => {
    await request(app.getHttpServer())
      .delete(`/v1/projects/${randomUUID()}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(404);
  });
});