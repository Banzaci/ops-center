import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';

@Injectable()
export class ProjectsRepository {
  // Reuse the shared database client to avoid additional connection pools.
  constructor(private readonly prisma: PrismaService) {}

  // Retrieve projects in a predictable order for consistent results.
  findAll() {
    return this.prisma.project.findMany({
      orderBy: { name: 'asc' },
    });
  }
}