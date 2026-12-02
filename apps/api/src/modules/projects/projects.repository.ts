import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { Prisma } from '../../infrastructure/database/generated/prisma/client.js';
import { ProjectHasServicesError } from './errors/project-has-services.error.js';

@Injectable()
export class ProjectsRepository {
  // Reuse the shared client to avoid additional connection pools.
  constructor(private readonly prisma: PrismaService) {}

  // Return projects in a predictable order.
  findAll() {
    return this.prisma.project.findMany({
      orderBy: { name: 'asc' },
    });
  }

  // Retrieve a project using its indexed primary key.
  findById(id: string) {
    return this.prisma.project.findUnique({
      where: { id },
    });
  }

  // Isolate project persistence from business logic.
  create(name: string) {
    return this.prisma.project.create({
      data: { name },
    });
  }

  // Update directly to avoid a race condition between read and write.
  update(id: string, name: string) {
    return this.handleMissingRecord(
      this.prisma.project.update({
        where: { id },
        data: { name },
      }),
    );
  }

  // Delete directly to avoid relying on a previous existence check.
  // Preserve dependent services by respecting database constraints.
  async remove(id: string) {
    try {
      return await this.handleMissingRecord(
        this.prisma.project.delete({
          where: { id },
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