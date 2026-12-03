import { Test } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MembershipsService } from './memberships.service.js';
import { UserRole } from '../../../infrastructure/database/generated/prisma/enums.js';
import { MembershipsRepository } from './dto/memberships.repository.js';

const user = {
  id: 'owner-1',
  role: UserRole.OWNER,
};

const projectId = 'project-1';
const workerId = 'worker-1';

describe('MembershipsService', () => {
  let service: MembershipsService;

  const repositoryMock = {
    findAll: vi.fn(),
    create: vi.fn(),
    remove: vi.fn(),
  };

  // Isolate business logic from database operations.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        MembershipsService,
        {
          provide: MembershipsRepository,
          useValue: repositoryMock,
        },
      ],
    }).compile();

    service = module.get(MembershipsService);
  });

  // Return members of an accessible project.
  it('should return project members', async () => {
    const members = [{ userId: workerId }];

    repositoryMock.findAll.mockResolvedValue(members);

    expect(
      await service.findAll(user, projectId),
    ).toEqual(members);

    expect(repositoryMock.findAll).toHaveBeenCalledWith(
      user,
      projectId,
    );
  });

  // Allow projects without members.
  it('should return an empty collection', async () => {
    repositoryMock.findAll.mockResolvedValue([]);

    expect(
      await service.findAll(user, projectId),
    ).toEqual([]);
  });

  // Reject access to an unavailable project.
  it('should reject listing an inaccessible project', async () => {
    repositoryMock.findAll.mockResolvedValue(null);

    await expect(
      service.findAll(user, projectId),
    ).rejects.toThrow(NotFoundException);
  });

  // Assign an eligible worker.
  it('should add a project member', async () => {
    repositoryMock.create.mockResolvedValue('success');

    await expect(
      service.create(user, projectId, { userId: workerId }),
    ).resolves.toBeUndefined();

    expect(repositoryMock.create).toHaveBeenCalledWith(
      user,
      projectId,
      workerId,
    );
  });

  // Reject membership creation for inaccessible projects.
  it('should reject an inaccessible project', async () => {
    repositoryMock.create.mockResolvedValue(
      'project-not-found',
    );

    await expect(
      service.create(user, projectId, { userId: workerId }),
    ).rejects.toThrow('Project not found');
  });

  // Reject missing or ineligible workers.
  it('should reject an unavailable worker', async () => {
    repositoryMock.create.mockResolvedValue(
      'worker-not-found',
    );

    await expect(
      service.create(user, projectId, { userId: workerId }),
    ).rejects.toThrow('Worker not found');
  });

  // Remove an existing membership.
  it('should remove a project member', async () => {
    repositoryMock.remove.mockResolvedValue(true);

    await expect(
      service.remove(user, projectId, workerId),
    ).resolves.toBeUndefined();

    expect(repositoryMock.remove).toHaveBeenCalledWith(
      user,
      projectId,
      workerId,
    );
  });

  // Reject removal from inaccessible projects.
  it('should reject unauthorized membership removal', async () => {
    repositoryMock.remove.mockResolvedValue(false);

    await expect(
      service.remove(user, projectId, workerId),
    ).rejects.toThrow(NotFoundException);
  });
});