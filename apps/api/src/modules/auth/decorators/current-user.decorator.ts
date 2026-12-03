import {
  createParamDecorator,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';

import type { UserRole } from '../../../infrastructure/database/generated/prisma/client.js';

export type AuthenticatedUser = {
  id: string;
  role: UserRole;
};

// Extract the authenticated identity from the request.
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const request = context.switchToHttp().getRequest<{
      user?: AuthenticatedUser;
    }>();

    if (!request.user) {
      throw new UnauthorizedException();
    }

    return request.user;
  },
);