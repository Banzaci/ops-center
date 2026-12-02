import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Test } from '@nestjs/testing';
import { ServicesController } from './services.controller.js';
import { ServicesService } from './services.service.js';

describe('ServicesController', () => {
  let controller: ServicesController;

  const serviceMock = {
    findAll: vi.fn(),
    create: vi.fn(),
  };

  // Replace the service to isolate controller behavior.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module = await Test.createTestingModule({
      controllers: [ServicesController],
      providers: [
        {
          provide: ServicesService,
          useValue: serviceMock,
        },
      ],
    }).compile();

    controller = module.get(ServicesController);
  });

  // Verify that the project identifier reaches the service.
  it('should list services', async () => {
    serviceMock.findAll.mockResolvedValue([]);

    expect(await controller.findAll('project-id')).toEqual([]);
    expect(serviceMock.findAll).toHaveBeenCalledWith('project-id');
  });

  // Verify that registration delegates both identifier and payload.
  it('should create a service', async () => {
    const dto = { name: 'API' };

    serviceMock.create.mockResolvedValue(dto);

    expect(await controller.create('project-id', dto)).toEqual(dto);

    expect(serviceMock.create).toHaveBeenCalledWith('project-id', dto);
  });
});