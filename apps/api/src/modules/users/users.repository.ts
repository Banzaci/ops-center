import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';

@Injectable()
export class UsersRepository {
  // Reuse the shared database connection pool.
  constructor(private readonly prisma: PrismaService) {}

  // Retrieve current account permissions without exposing credentials.
  findByIdForAuthentication(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        role: true,
        isActive: true,
        deleted: true,
        emailVerified: true,
      },
    });
  }

  // Retrieve credentials required for password-based authentication.
  findForAuthentication(email: string) {
    return this.prisma.user.findUnique({
      where: {
        email: email.trim().toLowerCase(),
      },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        role: true,
        emailVerified: true,
        isActive: true,
        deleted: true,
      },
    });
  }

  // Enforce the owner role to prevent privilege escalation.
  createOwner(email: string, passwordHash: string) {
    return this.prisma.user.create({
      data: {
        email: email.trim().toLowerCase(),
        passwordHash,
        role: 'OWNER',
      },
      select: {
        id: true,
        email: true,
        role: true,
        emailVerified: true,
        createdAt: true,
      },
    });
  }

  // Record successful authentication for security auditing.
  async updateLastLogin(id: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: {
        lastLoginAt: new Date(),
      },
    });
  }
}