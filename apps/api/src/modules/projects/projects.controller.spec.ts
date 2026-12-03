import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProjectsController } from './projects.controller.js';
import { ProjectsService } from './projects.service.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

const user = {
  id: 'user-1',
  role: UserRole.OWNER,
};

describe('ProjectsController', () => {
  let controller: ProjectsController;

  const serviceMock = {
    findAll: vi.fn(),
    create: vi.fn()
  };

  // Isolate HTTP controller behavior from business logic.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module = await Test.createTestingModule({
      controllers: [ProjectsController],
      providers: [
        {
          provide: ProjectsService,
          useValue: serviceMock,
        },
      ],
    }).compile();

    controller = module.get(ProjectsController);
  });

  // Verify that the controller is initialized correctly.
  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // Ensure project retrieval is delegated to the service.
  it('should return all projects', async () => {
    const projects = [
      { id: '1', name: 'Roominary' },
    ];

    serviceMock.findAll.mockResolvedValue(projects);

    expect(await controller.findAll(user)).toEqual(projects);
    expect(serviceMock.findAll).toHaveBeenCalledWith(user);
  });

  // Verify that validated project data reaches the service.
  it('should create a project', async () => {
    const dto = { name: 'Roominary' };
    const project = { id: '1', ...dto };

    serviceMock.create.mockResolvedValue(project);

    expect(await controller.create(user, dto)).toEqual(project);
    expect(serviceMock.create).toHaveBeenCalledWith(user, dto);
  });
});