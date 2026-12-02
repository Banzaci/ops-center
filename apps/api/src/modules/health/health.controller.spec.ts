import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';

describe('HealthController', () => {
  let controller: HealthController;

  // Mock the service to test the controller in isolation.
  const healthServiceMock = {
    check: vi.fn().mockReturnValue({ status: 'ok' }),
  };

  // Register dependencies to create an isolated testing environment.
  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: HealthService,
          useValue: healthServiceMock,
        },
      ],
    }).compile();

    controller = module.get(HealthController);
  });

  // Verify that dependency injection initializes the controller.
  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // Verify that the controller delegates health checks to the service.
  it('should return a healthy status', () => {
    expect(controller.check()).toEqual({ status: 'ok' });
    expect(healthServiceMock.check).toHaveBeenCalledOnce();
  });
});