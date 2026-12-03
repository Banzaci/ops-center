import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../src/infrastructure/database/prisma.service.js';
import { UserRole } from '../../src/infrastructure/database/generated/prisma/enums.js';

// Create an isolated test identity for authenticated API requests.
export async function createAuthenticatedTestUser(
  app: INestApplication,
  prisma: PrismaService,
  role: UserRole = UserRole.OWNER,
) {
  if (
    !process.env.DATABASE_URL ||
    new URL(process.env.DATABASE_URL).pathname !== '/ops_center_test'
  ) {
    throw new Error('A dedicated test database is required');
  }

  const user = await prisma.user.create({
    data: {
      email: `e2e-${randomUUID()}@example.com`,
      passwordHash: 'unused-test-hash',
      role,
      emailVerified: true,
      isActive: true,
    },
  });

  try {
    const jwt = app.get(JwtService);

    const token = await jwt.signAsync({
      sub: user.id,
    });

    return {
      userId: user.id,
      token,
    };
  } catch (error) {
    await prisma.user.delete({ where: { id: user.id } });
    throw error;
  }
}