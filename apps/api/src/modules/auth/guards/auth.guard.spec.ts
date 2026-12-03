import {
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthGuard } from './auth.guard.js';
import { UsersRepository } from '../../users/users.repository.js';

describe('AuthGuard', () => {
  let guard: AuthGuard;

  const jwtMock = {
    verifyAsync: vi.fn(),
  };

  const reflectorMock = {
    getAllAndOverride: vi.fn(),
  };

  const usersMock = {
    findByIdForAuthentication: vi.fn(),
  };

  const user = {
    id: randomUUID(),
    role: 'OWNER',
    isActive: true,
    deleted: false,
    emailVerified: true,
  };

  // Simulate an HTTP execution context without starting a server.
  function createContext(authorization?: string) {
    const request = {
      headers: { authorization },
      user: undefined,
    };

    const context = {
      getType: () => 'http',
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;

    return { context, request };
  }

  // Reset dependencies to keep authentication tests independent.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        AuthGuard,
        { provide: JwtService, useValue: jwtMock },
        { provide: Reflector, useValue: reflectorMock },
        { provide: UsersRepository, useValue: usersMock },
      ],
    }).compile();

    guard = module.get(AuthGuard);
  });

  // Allow explicitly public endpoints without credentials.
  it('should allow public endpoints', async () => {
    reflectorMock.getAllAndOverride.mockReturnValue(true);

    const { context } = createContext();

    expect(await guard.canActivate(context)).toBe(true);
    expect(jwtMock.verifyAsync).not.toHaveBeenCalled();
  });

  // Deny anonymous access to protected endpoints.
  it('should reject missing tokens', async () => {
    const { context } = createContext();

    await expect(guard.canActivate(context))
      .rejects.toThrow(UnauthorizedException);
  });

  // Reject tokens that fail cryptographic verification.
  it('should reject invalid tokens', async () => {
    jwtMock.verifyAsync.mockRejectedValue(new Error('Invalid token'));

    const { context } = createContext('Bearer invalid-token');

    await expect(guard.canActivate(context))
      .rejects.toThrow(UnauthorizedException);
  });

  // Attach the current identity after successful authentication.
  it('should authenticate a valid user', async () => {
    jwtMock.verifyAsync.mockResolvedValue({
      sub: user.id,
      exp: Math.floor(Date.now() / 1000) + 900,
    });

    usersMock.findByIdForAuthentication.mockResolvedValue(user);

    const { context, request } = createContext('Bearer valid-token');

    expect(await guard.canActivate(context)).toBe(true);

    expect(request.user).toEqual({
      id: user.id,
      role: user.role,
    });
  });

  // Enforce account restrictions even when the token is valid.
  it.each([
    { isActive: false },
    { deleted: true },
    { emailVerified: false },
  ])('should reject restricted accounts: %j', async (changes) => {
    jwtMock.verifyAsync.mockResolvedValue({
      sub: user.id,
      exp: Math.floor(Date.now() / 1000) + 900,
    });

    usersMock.findByIdForAuthentication.mockResolvedValue({
      ...user,
      ...changes,
    });

    const { context } = createContext('Bearer valid-token');

    await expect(guard.canActivate(context))
      .rejects.toThrow(UnauthorizedException);
  });
});