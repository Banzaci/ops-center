import { describe, expect, it, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';

import { LogsService } from './logs.service.js';
import type { LogsRepository } from './logs.repository.js';
import type { LokiClient } from './loki.client.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

describe('LogsService', () => {
  const user = {
    id: 'user-id',
    role: UserRole.OWNER,
  };

  // Create isolated dependencies for each test.
  function setup() {
    const repository = {
      findAccessibleService: vi.fn(),
    };

    const loki = {
      getServiceLogs: vi.fn(),
    };

    const service = new LogsService(
      repository as unknown as LogsRepository,
      loki as unknown as LokiClient,
    );

    return { service, repository, loki };
  }

  it('should retrieve logs for accessible services', async () => {
    const { service, repository, loki } = setup();

    repository.findAccessibleService.mockResolvedValue({
      id: 'service-id',
    });

    loki.getServiceLogs.mockResolvedValue([]);

    expect(
      await service.findByService(
        user,
        'project-id',
        'service-id',
      ),
    ).toEqual([]);

    expect(loki.getServiceLogs)
      .toHaveBeenCalledWith('service-id');
  });

  it('should reject inaccessible services', async () => {
    const { service, repository, loki } = setup();

    repository.findAccessibleService.mockResolvedValue(null);

    await expect(
      service.findByService(
        user,
        'project-id',
        'service-id',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(loki.getServiceLogs)
      .not.toHaveBeenCalled();
  });
});