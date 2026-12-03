import {
  Injectable,
  ForbiddenException,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import type { UserRole } from '../../../infrastructure/database/generated/prisma/client.js';
import { ROLES_KEY } from '../decorators/roles.decorator.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';

@Injectable()
export class RolesGuard implements CanActivate {
  // Inject Reflector to read authorization metadata.
  constructor(private readonly reflector: Reflector) {}

  // Enforce declared permissions and deny undefined access by default.
  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') {
      return false;
    }

    const targets = [
      context.getHandler(),
      context.getClass(),
    ];

    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_KEY,
      targets,
    );

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      user?: {
        id: string;
        role: UserRole;
      };
    }>();

    if (!request.user) {
      throw new UnauthorizedException();
    }

    const requiredRoles =
      this.reflector.getAllAndOverride<UserRole[]>(
        ROLES_KEY,
        targets,
      );

    if (!requiredRoles?.includes(request.user.role)) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}