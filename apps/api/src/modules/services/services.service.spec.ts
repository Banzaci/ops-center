import { Test } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ServicesService } from './services.service.js';
import { ServicesRepository } from './services.repository.js';

describe('ServicesService', () => {
  let service: ServicesService;

  const repositoryMock = {
    findByProjectId: vi.fn(),
    create: vi.fn(),
    updateMonitoring: vi.fn()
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

  // Allow projects to exist without registered services.
  it('should return an empty collection', async () => {
    repositoryMock.findByProjectId.mockResolvedValue([]);

    expect(await service.findAll('project-id')).toEqual([]);
  });

  // Distinguish a missing project from an empty collection.
  it('should reject a missing project', async () => {
    repositoryMock.findByProjectId.mockResolvedValue(null);

    await expect(
      service.findAll('project-id'),
    ).rejects.toThrow(NotFoundException);
  });

  // Verify that service registration preserves the project relationship.
  it('should create a service', async () => {
    const result = { name: 'Backend API', projectId: 'project-id' };

    repositoryMock.create.mockResolvedValue(result);

    expect(
      await service.create('project-id', { name: 'Backend API' }),
    ).toEqual(result);

    expect(repositoryMock.create).toHaveBeenCalledWith(
      'project-id',
      'Backend API',
    );
  });

  // Reject registration when the parent project does not exist.
  it('should reject creation for a missing project', async () => {
    repositoryMock.create.mockResolvedValue(null);

    await expect(
      service.create('project-id', { name: 'API' }),
    ).rejects.toThrow(NotFoundException);
  });

  // Prevent updates when the service does not belong to the project.
  it('should reject a missing service', async () => {
    repositoryMock.updateMonitoring.mockResolvedValue(null);

    await expect(
      service.updateMonitoring('project-id', 'service-id', {
        healthCheckUrl: 'https://example.com/health',
        intervalSeconds: 60,
        timeoutMs: 5000,
        expectedStatusCode: 200,
        monitoringEnabled: true,
      }),
    ).rejects.toThrow(NotFoundException);
  });
});