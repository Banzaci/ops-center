import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProjectsRepository } from './projects.repository.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

const user = {
  id: 'user-1',
  role: UserRole.OWNER,
};

describe('ProjectsRepository', () => {
  let repository: ProjectsRepository;

  const prismaMock = {
    project: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
  };

  // Isolate repository behavior from the actual database.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        ProjectsRepository,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    repository = module.get(ProjectsRepository);
  });

  // Verify that accessible projects are ordered alphabetically.
  it('should retrieve accessible projects ordered by name', async () => {
    const projects = [
      { id: '1', name: 'Roominary' },
    ];

    prismaMock.project.findMany.mockResolvedValue(projects);

    expect(await repository.findAll(user)).toEqual(projects);

    expect(prismaMock.project.findMany).toHaveBeenCalledWith({
      where: { ownerId: user.id },
      orderBy: { name: 'asc' },
    });
  });

  // Return an empty collection when no accessible projects exist.
  it('should return an empty array when no projects exist', async () => {
    prismaMock.project.findMany.mockResolvedValue([]);

    expect(await repository.findAll(user)).toEqual([]);
  });

  // Verify that project ownership is assigned correctly.
  it('should create a project', async () => {
    const project = {
      id: '1',
      name: 'Roominary',
      ownerId: user.id,
    };

    prismaMock.project.create.mockResolvedValue(project);

    expect(
      await repository.create(user, 'Roominary'),
    ).toEqual(project);

    expect(prismaMock.project.create).toHaveBeenCalledWith({
      data: {
        name: 'Roominary',
        ownerId: user.id,
      },
    });
  });
});