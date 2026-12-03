import { Test } from '@nestjs/testing';
import {
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthService } from './auth.service.js';
import { UsersRepository } from '../users/users.repository.js';
import { PasswordService } from '../users/security/password.service.js';

describe('AuthService', () => {
  let service: AuthService;

  const usersMock = {
    createOwner: vi.fn(),
    findForAuthentication: vi.fn(),
    updateLastLogin: vi.fn(),
  };

  const passwordMock = {
    hash: vi.fn(),
    verify: vi.fn(),
  };

  const jwtMock = {
    signAsync: vi.fn(),
  };

  const credentials = {
    email: 'test@example.com',
    password: 'ExamplePassword123!',
  };

  const validUser = {
    id: 'user-id',
    email: credentials.email,
    passwordHash: 'stored-hash',
    role: 'OWNER',
    isActive: true,
    deleted: false,
    emailVerified: true,
  };

  // Replace external dependencies to isolate authentication rules.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersRepository, useValue: usersMock },
        { provide: PasswordService, useValue: passwordMock },
        { provide: JwtService, useValue: jwtMock },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  // Ensure registration stores a hash instead of a plaintext password.
  it('should register an owner', async () => {
    const user = { id: 'user-id', role: 'OWNER' };

    passwordMock.hash.mockResolvedValue('hashed-password');
    usersMock.createOwner.mockResolvedValue(user);

    expect(await service.register(credentials)).toEqual(user);

    expect(usersMock.createOwner).toHaveBeenCalledWith(
      credentials.email,
      'hashed-password',
    );
  });

  // Prevent duplicate accounts from being registered.
  it('should reject duplicate registration', async () => {
    passwordMock.hash.mockResolvedValue('hashed-password');
    usersMock.createOwner.mockResolvedValue(null);

    await expect(service.register(credentials))
      .rejects.toThrow(ConflictException);
  });

  // Issue a token only after successful authentication.
  it('should authenticate a valid user', async () => {
    usersMock.findForAuthentication.mockResolvedValue(validUser);
    passwordMock.verify.mockResolvedValue(true);
    jwtMock.signAsync.mockResolvedValue('test-token');

    expect(await service.login(credentials)).toEqual({
      accessToken: 'test-token',
      tokenType: 'Bearer',
      expiresIn: 900,
    });

    expect(jwtMock.signAsync).toHaveBeenCalledWith({
      sub: validUser.id,
    });

    expect(usersMock.updateLastLogin)
      .toHaveBeenCalledWith(validUser.id);
  });

  // Prevent authentication with an incorrect password.
  it('should reject an invalid password', async () => {
    usersMock.findForAuthentication.mockResolvedValue(validUser);
    passwordMock.verify.mockResolvedValue(false);

    await expect(service.login(credentials))
      .rejects.toThrow(UnauthorizedException);

    expect(jwtMock.signAsync).not.toHaveBeenCalled();
  });

  // Avoid issuing tokens for accounts that do not exist.
  it('should reject an unknown user', async () => {
    usersMock.findForAuthentication.mockResolvedValue(null);

    await expect(service.login(credentials))
      .rejects.toThrow(UnauthorizedException);
  });

  // Enforce account restrictions before issuing access tokens.
  it.each([
    { isActive: false },
    { deleted: true },
    { emailVerified: false },
  ])('should reject restricted accounts: %j', async (changes) => {
    usersMock.findForAuthentication.mockResolvedValue({
      ...validUser,
      ...changes,
    });

    passwordMock.verify.mockResolvedValue(true);

    await expect(service.login(credentials))
      .rejects.toThrow(UnauthorizedException);

    expect(jwtMock.signAsync).not.toHaveBeenCalled();
  });
});