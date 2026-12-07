import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { projectReadScope } from '../projects/policies/project-access.policy.js';

@Injectable()
export class LogsRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Restrict log access to authorized project services.
  findAccessibleService(
    user: AuthenticatedUser,
    projectId: string,
    serviceId: string,
  ) {
    return this.prisma.service.findFirst({
      where: {
        id: serviceId,
        projectId,
        project: projectReadScope(user),
      },
      select: { id: true },
    });
  }
}