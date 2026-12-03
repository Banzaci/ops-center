import type { Prisma } from '../../../infrastructure/database/generated/prisma/client.js';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { UserRole } from '../../../infrastructure/database/generated/prisma/enums.js';
// Restrict which projects the user can read.
export function projectReadScope(
  user: AuthenticatedUser,
): Prisma.ProjectWhereInput {
  switch (user.role) {
    case UserRole.ADMIN:
      return {};

    case UserRole.OWNER:
      return { ownerId: user.id };

    case UserRole.WORKER:
      return {
        memberships: {
          some: { userId: user.id },
        },
      };

    default:
      return { OR: [] };
  }
}

// Restrict which projects the user can modify.
export function projectWriteScope(
  user: AuthenticatedUser,
): Prisma.ProjectWhereInput {
  switch (user.role) {
    case UserRole.ADMIN:
      return {};

    case UserRole.OWNER:
      return { ownerId: user.id };

    default:
      return { OR: [] };
  }
}