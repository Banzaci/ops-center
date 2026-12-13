import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { IncidentsRepository } from './incidents.repository.js';
import { MonitoringService } from '../monitoring/monitoring.service.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';

@Injectable()
export class RecoveryExecutionService {
  constructor(
    private readonly repository: IncidentsRepository,
    private readonly monitoring: MonitoringService,
  ) {}

  // Execute only approved and accessible recovery actions.
  async execute(
    user: AuthenticatedUser,
    projectId: string,
    incidentId: string,
  ) {
    if (
      user.role !== UserRole.ADMIN &&
      user.role !== UserRole.OWNER
    ) {
      throw new ForbiddenException();
    }

    const claim = await this.repository.claimRecoveryAction(
      user,
      projectId,
      incidentId,
    );

    if (claim.status === 'not_found') {
      throw new NotFoundException('Recovery action not found');
    }

    if (claim.status === 'conflict') {
      throw new ConflictException(
        'Recovery action cannot be executed',
      );
    }

    let result;

    try {
      result = await this.monitoring.runHealthCheck(
        claim.serviceId,
      );
    } catch {
      return this.repository.finishRecoveryAction(
        incidentId,
        'FAILED',
        null,
        'Health check execution failed',
      );
    }

    if (!result) {
      return this.repository.finishRecoveryAction(
        incidentId,
        'FAILED',
        null,
        'Monitoring is unavailable or disabled',
      );
    }

    return this.repository.finishRecoveryAction(
      incidentId,
      'SUCCEEDED',
      result.status,
      null,
    );
  }
}