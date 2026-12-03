import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createAuthenticatedTestUser } from '../helpers/auth.helper.js';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/config/app.config.js';
import { PrismaService } from '../../src/infrastructure/database/prisma.service.js';

describe('Auth E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const credentials = {
    email: `e2e-${randomUUID()}@example.com`,
    password: 'ExamplePassword123!',
  };

  // Ensure authentication tests never modify development data.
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
  });

  // Remove test accounts and release application resources.
  afterAll(async () => {
    try {
      await prisma?.user.deleteMany({
        where: { email: credentials.email },
      });
    } finally {
      await app?.close();
    }
  });

  // Verify account registration, restrictions and token issuance.
  it('should register and authenticate an owner', async () => {
    const response = await request(app.getHttpServer())
      .post('/v1/auth/register')
      .send(credentials)
      .expect(201);

    expect(response.body.role).toBe('OWNER');
    expect(response.body).not.toHaveProperty('passwordHash');

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: credentials.email },
    });

    expect(user.passwordHash).toMatch(/^scrypt-v1:/);
    expect(user.emailVerified).toBe(false);

    await request(app.getHttpServer())
      .post('/v1/auth/register')
      .send(credentials)
      .expect(409);

    await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send(credentials)
      .expect(401);

    // Simulate email verification until the verification feature exists.
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true },
    });

    await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ ...credentials, password: 'incorrect' })
      .expect(401);

    const login = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send(credentials)
      .expect(200);

    const jwt = app.get(JwtService);

    const payload = await jwt.verifyAsync(
      login.body.accessToken,
    );

    expect(payload.sub).toBe(user.id);
    expect(payload.exp - payload.iat).toBe(900);

    const updatedUser = await prisma.user.findUnique({
      where: { id: user.id },
    });

    expect(updatedUser?.lastLoginAt).not.toBeNull();
  });

  // Prevent clients from assigning privileged roles.
  it('should reject client-controlled roles', async () => {
    await request(app.getHttpServer())
      .post('/v1/auth/register')
      .send({
        ...credentials,
        role: 'ADMIN',
      })
      .expect(400);
  });

  // Reject malformed credentials before authentication.
  it('should reject an invalid email', async () => {
    await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({
        email: 'invalid-email',
        password: 'ExamplePassword123!',
      })
      .expect(400);
  });

  // Prevent anonymous access to protected resources.
  it('should reject unauthenticated requests', async () => {
    await request(app.getHttpServer())
      .get('/v1/projects')
      .expect(401);
  });

  // Reject forged or malformed access tokens.
  it('should reject invalid access tokens', async () => {
    await request(app.getHttpServer())
      .get('/v1/projects')
      .set('Authorization', 'Bearer invalid-token')
      .expect(401);
  });

  // Reject expired tokens even when they have a valid signature.
  it('should reject expired access tokens', async () => {
    const jwt = app.get(JwtService);

    const token = await jwt.signAsync(
      { sub: randomUUID() },
      { expiresIn: -1 },
    );

    await request(app.getHttpServer())
      .get('/v1/projects')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });

  // Keep the liveness endpoint accessible to monitoring systems.
  it('should allow public health checks', async () => {
    await request(app.getHttpServer())
      .get('/v1/health')
      .expect(200);
  });

  // Verify role enforcement through the complete HTTP request lifecycle.
  it.each([
    ['ADMIN', 200],
    ['OWNER', 200],
    ['WORKER', 403],
  ] as const)('should enforce permissions for %s', async (role, status) => {
    const user = await createAuthenticatedTestUser(
      app,
      prisma,
      role,
    );

    try {
      await request(app.getHttpServer())
        .get('/v1/projects')
        .set('Authorization', `Bearer ${user.token}`)
        .expect(status);
    } finally {
      // Remove only the identity created by this test.
      await prisma.user.delete({
        where: { id: user.userId },
      });
    }
  });

  // Verify session access for every supported role.
  it.each(['ADMIN', 'OWNER', 'WORKER'] as const)(
    'should return the current %s identity',
    async (role) => {
      const user = await createAuthenticatedTestUser(
        app,
        prisma,
        role,
      );

      try {
        await request(app.getHttpServer())
          .get('/v1/auth/me')
          .set('Authorization', `Bearer ${user.token}`)
          .expect(200)
          .expect({
            id: user.userId,
            role,
          });
      } finally {
        await prisma.user.delete({
          where: { id: user.userId },
        });
      }
    },
  );

  // Reject requests without an authenticated session.
  it('should reject anonymous session requests', async () => {
    await request(app.getHttpServer())
      .get('/v1/auth/me')
      .expect(401);
  });
});