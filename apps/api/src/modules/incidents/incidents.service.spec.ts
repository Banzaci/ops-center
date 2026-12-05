import { describe, expect, it, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';

import { IncidentsService } from './incidents.service.js';
import type { IncidentsRepository } from './incidents.repository.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

describe('IncidentsService', () => {
  const user = {
    id: 'user-id',
    role: UserRole.OWNER,
  };

  // Create isolated dependencies for each test.
  function setup() {
    const repository = {
      findAccessibleProject: vi.fn(),
      findByProject: vi.fn(),
    };

    const service = new IncidentsService(
      repository as unknown as IncidentsRepository,
    );

    return { repository, service };
  }

  it('should return incident history', async () => {
    const { repository, service } = setup();

    repository.findAccessibleProject.mockResolvedValue({
      id: 'project-id',
    });

    repository.findByProject.mockResolvedValue([]);

    expect(
      await service.findByProject(user, 'project-id'),
    ).toEqual([]);

    expect(repository.findByProject)
      .toHaveBeenCalledWith(user, 'project-id');
  });

  it('should reject inaccessible projects', async () => {
    const { repository, service } = setup();

    repository.findAccessibleProject.mockResolvedValue(null);

    await expect(
      service.findByProject(user, 'project-id'),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(repository.findByProject)
      .not.toHaveBeenCalled();
  });
});