import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { z } from 'zod';

import { UsersRepository } from '../../users/users.repository.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import type { UserRole } from '../../../infrastructure/database/generated/prisma/client.js';

type AuthenticatedRequest = Request & {
  user?: {
    id: string;
    role: UserRole;
  };
};

@Injectable()
export class AuthGuard implements CanActivate {
  // Inject dedicated providers to keep authentication responsibilities separate.
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
    private readonly usersRepository: UsersRepository,
  ) {}

  // Protect endpoints unless public access is explicitly permitted.
  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') {
      return false;
    }

    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (isPublic) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException();
    }

    let payload: { sub?: unknown; exp?: unknown };

    try {
      payload = await this.jwtService.verifyAsync(token);
    } catch {
      throw new UnauthorizedException();
    }

    if (
      !payload ||
      !z.uuid().safeParse(payload.sub).success ||
      typeof payload.exp !== 'number'
    ) {
      throw new UnauthorizedException();
    }

    const user = await this.usersRepository.findByIdForAuthentication(
      payload.sub as string,
    );

    if (
      !user ||
      !user.isActive ||
      user.deleted ||
      !user.emailVerified
    ) {
      throw new UnauthorizedException();
    }

    // Attach the current identity for downstream authorization.
    request.user = {
      id: user.id,
      role: user.role,
    };

    return true;
  }

  // Extract bearer credentials without accepting malformed headers.
  private extractToken(request: Request): string | undefined {
    const header = request.headers.authorization;

    if (!header) {
      return undefined;
    }

    const [scheme, token, ...extra] = header.split(' ');

    return scheme.toLowerCase() === 'bearer' && extra.length === 0
      ? token
      : undefined;
  }
}