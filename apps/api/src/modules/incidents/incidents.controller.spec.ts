import { describe, expect, it, vi } from 'vitest';

import { IncidentsController } from './incidents.controller.js';
import type { IncidentsService } from './incidents.service.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

describe('IncidentsController', () => {
  it('should return project incidents', async () => {
    const service = {
      findByProject: vi.fn().mockResolvedValue([]),
    };

    const controller = new IncidentsController(
      service as unknown as IncidentsService,
    );

    const user = {
      id: 'user-id',
      role: UserRole.OWNER,
    };

    expect(
      await controller.findByProject(user, 'project-id'),
    ).toEqual([]);

    expect(service.findByProject)
      .toHaveBeenCalledWith(user, 'project-id');
  });
});