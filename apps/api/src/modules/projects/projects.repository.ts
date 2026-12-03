import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { Prisma } from '../../infrastructure/database/generated/prisma/client.js';
import { ProjectHasServicesError } from './errors/project-has-services.error.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';

import {
  projectReadScope,
  projectWriteScope,
} from './policies/project-access.policy.js';

@Injectable()
export class ProjectsRepository {
  // Reuse the shared client to avoid additional connection pools.
  constructor(private readonly prisma: PrismaService) {}

  // Return accessible projects in a predictable order.
  findAll(user: AuthenticatedUser) {
    return this.prisma.project.findMany({
      where: projectReadScope(user),
      orderBy: { name: 'asc' },
    });
  }

  // Retrieve a project within the user's access scope.
  findById(user: AuthenticatedUser, id: string) {
    return this.prisma.project.findUnique({
      where: {
        id,
        AND: projectReadScope(user),
      },
    });
  }

  // Assign ownership using the authenticated identity.
  create(user: AuthenticatedUser, name: string) {
    return this.prisma.project.create({
      data: {
        name,
        ownerId: user.id,
      },
    });
  }

  // Apply authorization and modification in the same operation.
  update(user: AuthenticatedUser, id: string, name: string) {
    return this.handleMissingRecord(
      this.prisma.project.update({
        where: {
          id,
          AND: projectWriteScope(user),
        },
        data: { name },
      }),
    );
  }

  // Delete an accessible project while preserving constraints.
  async remove(user: AuthenticatedUser, id: string) {
    try {
      return await this.handleMissingRecord(
        this.prisma.project.delete({
          where: {
            id,
            AND: projectWriteScope(user),
          },
        }),
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new ProjectHasServicesError();
      }

      throw error;
    }
  }

  // Hide Prisma-specific errors from the business layer.
  private async handleMissingRecord<T>(
    operation: Promise<T>,
  ): Promise<T | null> {
    try {
      return await operation;
    } catch (error) {
      console.error({
        name: error instanceof Error ? error.name : undefined,
        code: typeof error === 'object' && error !== null && 'code' in error
          ? error.code
          : undefined,
        isPrismaError: error instanceof Prisma.PrismaClientKnownRequestError,
      });
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return null;
      }

      throw error;
    }
  }
}