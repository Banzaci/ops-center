import { describe, expect, it, vi } from 'vitest';

import { AiController } from './ai.controller.js';
import type { AiService } from './ai.service.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

describe('AiController', () => {
  it('should delegate analysis to the AI service', async () => {
    const service = {
      analyzeService: vi.fn().mockResolvedValue({
        provider: 'mock',
      }),
    };

    const controller = new AiController(
      service as unknown as AiService,
    );

    const user = {
      id: 'user-id',
      role: UserRole.OWNER,
    };

    expect(
      await controller.analyzeService(
        user,
        'project-id',
        'service-id',
      ),
    ).toEqual({ provider: 'mock' });

    expect(service.analyzeService).toHaveBeenCalledWith(
      user,
      'project-id',
      'service-id',
    );
  });
});