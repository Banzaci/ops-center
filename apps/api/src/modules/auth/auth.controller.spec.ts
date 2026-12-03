import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

describe('AuthController', () => {
  let controller: AuthController;

  const serviceMock = {
    register: vi.fn(),
    login: vi.fn(),
  };

  const dto = {
    email: 'test@example.com',
    password: 'ExamplePassword123!',
  };

  // Isolate the controller from authentication dependencies.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: serviceMock },
      ],
    }).compile();

    controller = module.get(AuthController);
  });

  // Verify that registration data reaches the service.
  it('should register a user', async () => {
    serviceMock.register.mockResolvedValue({ role: 'OWNER' });

    expect(await controller.register(dto))
      .toEqual({ role: 'OWNER' });

    expect(serviceMock.register).toHaveBeenCalledWith(dto);
  });

  // Verify that login credentials reach the service.
  it('should authenticate a user', async () => {
    serviceMock.login.mockResolvedValue({
      accessToken: 'test-token',
    });

    expect(await controller.login(dto))
      .toEqual({ accessToken: 'test-token' });

    expect(serviceMock.login).toHaveBeenCalledWith(dto);
  });

  // Return the identity provided by the authentication guard.
  it('should return the authenticated user', () => {
    const user = {
      id: 'user-id',
      role: 'OWNER',
    } as const;

    expect(controller.me({ user })).toEqual(user);
  });
});