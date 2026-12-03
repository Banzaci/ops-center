import {
  ForbiddenException,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RolesGuard } from './roles.guard.js';
import { ROLES_KEY } from '../decorators/roles.decorator.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';

import type { UserRole } from '../../../infrastructure/database/generated/prisma/client.js';

describe('RolesGuard', () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  // Simulate authenticated requests without starting NestJS.
  function createContext(role?: UserRole) {
    return {
      getType: () => 'http',
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          user: role ? { id: 'user-id', role } : undefined,
        }),
      }),
    } as unknown as ExecutionContext;
  }

  // Keep authorization tests independent.
  beforeEach(() => {
    vi.restoreAllMocks();

    vi.spyOn(reflector, 'getAllAndOverride')
      .mockImplementation((key) => {
        if (key === ROLES_KEY) {
          return ['ADMIN', 'OWNER'];
        }

        return false;
      });
  });

  // Verify access for explicitly permitted roles.
  it.each(['ADMIN', 'OWNER'] as const)(
    'should allow %s',
    (role) => {
      expect(guard.canActivate(createContext(role))).toBe(true);
    },
  );

  // Reject authenticated users without sufficient permissions.
  it('should reject workers', () => {
    expect(() => guard.canActivate(createContext('WORKER')))
      .toThrow(ForbiddenException);
  });

  // Reject anonymous access to protected endpoints.
  it('should reject unauthenticated users', () => {
    expect(() => guard.canActivate(createContext()))
      .toThrow(UnauthorizedException);
  });

  // Preserve access to explicitly public endpoints.
  it('should allow public endpoints', () => {
    vi.mocked(reflector.getAllAndOverride)
      .mockImplementation((key) => key === IS_PUBLIC_KEY);

    expect(guard.canActivate(createContext())).toBe(true);
  });

  // Prevent accidental access when permissions are not declared.
  it('should deny endpoints without roles', () => {
    vi.mocked(reflector.getAllAndOverride)
      .mockReturnValue(undefined);

    expect(() => guard.canActivate(createContext('OWNER')))
      .toThrow(ForbiddenException);
  });
});