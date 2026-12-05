import { describe, expect, it, vi } from 'vitest';

import { MonitoringController } from './monitoring.controller.js';
import type { MonitoringService } from './monitoring.service.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

describe('MonitoringController', () => {
  // Forward the authenticated user and resource identifiers.
  it('should return monitoring data', async () => {
    const result = {
      status: 'SUCCESS',
      successRate: 100,
    };

    const service = {
      getServiceMonitoring: vi.fn().mockResolvedValue(result),
    };

    const controller = new MonitoringController(
      service as unknown as MonitoringService,
    );

    const user = {
      id: 'user-id',
      role: UserRole.OWNER,
    };

    expect(
      await controller.getMonitoring(
        user,
        'project-id',
        'service-id',
      ),
    ).toEqual(result);

    expect(service.getServiceMonitoring)
      .toHaveBeenCalledWith(
        user,
        'project-id',
        'service-id',
      );
  });
});