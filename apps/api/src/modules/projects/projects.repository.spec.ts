import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProjectsRepository } from './projects.repository.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';

describe('ProjectsRepository', () => {
  let repository: ProjectsRepository;

  const prismaMock = {
    project: {
      findMany: vi.fn(),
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

  // Verify that projects are requested in alphabetical order.
  it('should retrieve projects ordered by name', async () => {
    const projects = [
      { id: '1', name: 'Roominary' },
    ];

    prismaMock.project.findMany.mockResolvedValue(projects);

    expect(await repository.findAll()).toEqual(projects);

    expect(prismaMock.project.findMany).toHaveBeenCalledWith({
      orderBy: { name: 'asc' },
    });
  });

  // Ensure an empty database returns an empty collection.
  it('should return an empty array when no projects exist', async () => {
    prismaMock.project.findMany.mockResolvedValue([]);

    expect(await repository.findAll()).toEqual([]);
  });
});