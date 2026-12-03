import { Test } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ServicesService } from './services.service.js';
import { ServicesRepository } from './services.repository.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

const user = {
  id: 'user-1',
  role: UserRole.OWNER,
};

describe('ServicesService', () => {
  let service: ServicesService;

  const repositoryMock = {
    findByProjectId: vi.fn(),
    create: vi.fn(),
    updateMonitoring: vi.fn(),
  };

  // Isolate business logic from database operations.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        ServicesService,
        {
          provide: ServicesRepository,
          useValue: repositoryMock,
        },
      ],
    }).compile();

    service = module.get(ServicesService);
  });

  // Allow accessible projects without registered services.
  it('should return an empty collection', async () => {
    repositoryMock.findByProjectId.mockResolvedValue([]);

    expect(
      await service.findAll(user, 'project-id'),
    ).toEqual([]);

    expect(repositoryMock.findByProjectId).toHaveBeenCalledWith(
      user,
      'project-id',
    );
  });

  // Reject missing or inaccessible projects.
  it('should reject a missing project', async () => {
    repositoryMock.findByProjectId.mockResolvedValue(null);

    await expect(
      service.findAll(user, 'project-id'),
    ).rejects.toThrow(NotFoundException);
  });

  // Verify that registration preserves identity and project.
  it('should create a service', async () => {
    const result = {
      name: 'Backend API',
      projectId: 'project-id',
    };

    repositoryMock.create.mockResolvedValue(result);

    expect(
      await service.create(user, 'project-id', {
        name: 'Backend API',
      }),
    ).toEqual(result);

    expect(repositoryMock.create).toHaveBeenCalledWith(
      user,
      'project-id',
      'Backend API',
    );
  });

  // Reject registration for inaccessible projects.
  it('should reject creation for a missing project', async () => {
    repositoryMock.create.mockResolvedValue(null);

    await expect(
      service.create(user, 'project-id', { name: 'API' }),
    ).rejects.toThrow(NotFoundException);
  });

  // Reject monitoring updates for inaccessible services.
  it('should reject a missing service', async () => {
    const dto = {
      healthCheckUrl: 'https://example.com/health',
      intervalSeconds: 60,
      timeoutMs: 5000,
      expectedStatusCode: 200,
      monitoringEnabled: true,
    };

    repositoryMock.updateMonitoring.mockResolvedValue(null);

    await expect(
      service.updateMonitoring(
        user,
        'project-id',
        'service-id',
        dto,
      ),
    ).rejects.toThrow(NotFoundException);

    expect(repositoryMock.updateMonitoring).toHaveBeenCalledWith(
      user,
      'project-id',
      'service-id',
      dto,
    );
  });
});