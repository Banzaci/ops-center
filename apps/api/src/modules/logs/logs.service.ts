import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { LogsRepository } from './logs.repository.js';
import { LokiClient } from './loki.client.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';

@Injectable()
export class LogsService {
  constructor(
    private readonly repository: LogsRepository,
    private readonly loki: LokiClient,
  ) {}

  // Verify project access before retrieving logs.
  async findByService(
    user: AuthenticatedUser,
    projectId: string,
    serviceId: string,
  ) {
    const service = await this.repository.findAccessibleService(
      user,
      projectId,
      serviceId,
    );

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    return this.loki.getServiceLogs(service.id);
  }

  // Retrieve logs for an internally verified incident target.
  findForIncidentAnalysis(serviceId: string) {
    return this.loki.getServiceLogs(serviceId);
  }
}