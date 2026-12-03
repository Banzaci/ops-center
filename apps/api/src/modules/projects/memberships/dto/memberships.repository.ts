import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service.js';
import { AuthenticatedUser } from '../../../auth/decorators/current-user.decorator.js';
import { projectWriteScope } from '../../policies/project-access.policy.js';
import { UserRole } from '../../../../infrastructure/database/generated/prisma/browser.js';

@Injectable()
export class MembershipsRepository {
  // Reuse the shared database connection pool.
  constructor(private readonly prisma: PrismaService) {}

  // Retrieve members of a manageable project.
  async findAll(user: AuthenticatedUser, projectId: string) {
    const project = await this.prisma.project.findUnique({
      where: {
        id: projectId,
        AND: projectWriteScope(user),
      },
      select: {
        memberships: {
          select: {
            userId: true,
            createdAt: true,
            user: {
              select: {
                email: true,
                role: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    return project?.memberships ?? null;
  }

  // Assign an eligible worker without creating duplicates.
  async create(
    user: AuthenticatedUser,
    projectId: string,
    userId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const project = await tx.project.findUnique({
        where: {
          id: projectId,
          AND: projectWriteScope(user),
        },
        select: { id: true },
      });

      if (!project) {
        return 'project-not-found' as const;
      }

      const worker = await tx.user.findUnique({
        where: {
          id: userId,
          role: UserRole.WORKER,
          isActive: true,
          deleted: false,
          emailVerified: true,
        },
        select: { id: true },
      });

      if (!worker) {
        return 'worker-not-found' as const;
      }

      await tx.projectMembership.createMany({
        data: { projectId, userId },
        skipDuplicates: true,
      });

      return 'success' as const;
    });
  }

  // Remove a membership without failing on repeated requests.
  async remove(
    user: AuthenticatedUser,
    projectId: string,
    userId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const project = await tx.project.findUnique({
        where: {
          id: projectId,
          AND: projectWriteScope(user),
        },
        select: { id: true },
      });

      if (!project) {
        return false;
      }

      await tx.projectMembership.deleteMany({
        where: {
          projectId,
          userId,
          project: {
            is: projectWriteScope(user),
          },
        },
      });

      return true;
    });
  }
}