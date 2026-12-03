import { Test } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProjectsService } from './projects.service.js';
import { ProjectsRepository } from './projects.repository.js';
import { ProjectHasServicesError } from './errors/project-has-services.error.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

const user = {
  id: 'user-1',
  role: UserRole.OWNER,
};

describe('ProjectsService', () => {
  let service: ProjectsService;

  const repositoryMock = {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  // Replace the repository to isolate business logic from database operations.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        ProjectsService,
        {
          provide: ProjectsRepository,
          useValue: repositoryMock,
        },
      ],
    }).compile();

    service = module.get(ProjectsService);
  });

  // Ensure the service retrieves accessible projects.
  it('should return accessible projects', async () => {
    const projects = [
      { id: '1', name: 'Roominary' },
    ];

    repositoryMock.findAll.mockResolvedValue(projects);

    expect(await service.findAll(user)).toEqual(projects);
    expect(repositoryMock.findAll).toHaveBeenCalledOnce();
    expect(repositoryMock.findAll).toHaveBeenCalledWith(user);
  });

  // Verify that registration is delegated to the repository.
  it('should create a project', async () => {
    const project = { id: '1', name: 'Roominary' };

    repositoryMock.create.mockResolvedValue(project);

    expect(
      await service.create(user, { name: 'Roominary' }),
    ).toEqual(project);

    expect(repositoryMock.create).toHaveBeenCalledWith(
      user,
      'Roominary',
    );
  });

  // Ensure missing projects produce a predictable application error.
  it('should reject an unknown project', async () => {
    repositoryMock.findById.mockResolvedValue(null);

    await expect(service.findById(user, '1')).rejects.toThrow(
      NotFoundException,
    );

    expect(repositoryMock.findById).toHaveBeenCalledWith(user, '1');
  });

  // Verify that updated project data is returned.
  it('should update a project', async () => {
    const project = { id: '1', name: 'Updated' };

    repositoryMock.update.mockResolvedValue(project);

    expect(
      await service.update(user, '1', { name: 'Updated' }),
    ).toEqual(project);

    expect(repositoryMock.update).toHaveBeenCalledWith(
      user,
      '1',
      'Updated',
    );
  });

  // Ensure updates fail correctly when the record no longer exists.
  it('should reject updating an unknown project', async () => {
    repositoryMock.update.mockResolvedValue(null);

    await expect(
      service.update(user, '1', { name: 'Updated' }),
    ).rejects.toThrow(NotFoundException);
  });

  // Ensure deletion does not expose database-specific errors.
  it('should reject deleting an unknown project', async () => {
    repositoryMock.remove.mockResolvedValue(null);

    await expect(service.remove(user, '1')).rejects.toThrow(
      NotFoundException,
    );

    expect(repositoryMock.remove).toHaveBeenCalledWith(user, '1');
  });

  // Verify that domain conflicts produce the correct HTTP exception.
  it('should reject deleting a project with services', async () => {
    repositoryMock.remove.mockRejectedValue(
      new ProjectHasServicesError(),
    );

    await expect(service.remove(user, '1')).rejects.toThrow(
      ConflictException,
    );
  });
});