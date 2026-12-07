import { describe, expect, it, vi } from 'vitest';

import { LogsController } from './logs.controller.js';
import type { LogsService } from './logs.service.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

describe('LogsController', () => {
  it('should return service logs', async () => {
    const service = {
      findByService: vi.fn().mockResolvedValue([]),
    };

    const controller = new LogsController(
      service as unknown as LogsService,
    );

    const user = {
      id: 'user-id',
      role: UserRole.OWNER,
    };

    expect(
      await controller.findByService(
        user,
        'project-id',
        'service-id',
      ),
    ).toEqual([]);

    expect(service.findByService).toHaveBeenCalledWith(
      user,
      'project-id',
      'service-id',
    );
  });
});