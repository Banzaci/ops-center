
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { IncidentsRepository } from './incidents.repository.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/browser.js';

@Injectable()
export class IncidentsService {
  constructor(
    private readonly repository: IncidentsRepository,
  ) {}

  // Return incident history for an accessible project.
  async findByProject(
    user: AuthenticatedUser,
    projectId: string,
  ) {
    const project = await this.repository.findAccessibleProject(
      user,
      projectId,
    );

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return this.repository.findByProject(user, projectId);
  }

  // Retrieve incident evidence for a specific service.
  findByService(
    user: AuthenticatedUser,
    projectId: string,
    serviceId: string,
  ) {
    return this.repository.findByService(
      user,
      projectId,
      serviceId,
    );
  }

  // Verify the incident analysis target.
  findAnalysisTarget(
    incidentId: string,
    serviceId: string,
  ) {
    return this.repository.findAnalysisTarget(
      incidentId,
      serviceId,
    );
  }

  // Only return reports for accessible incidents.
  async findIncidentAnalysis(
    user: AuthenticatedUser,
    projectId: string,
    incidentId: string,
  ) {
    const incident = await this.repository.findIncidentAnalysis(
      user,
      projectId,
      incidentId,
    );

    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    return {
      incidentId: incident.id,
      analysis: incident.analysis,
    };
  }

  // Retrieve evidence for automatic incident analysis.
  findForIncidentAnalysis(
    projectId: string,
    serviceId: string,
  ) {
    return this.repository.findForIncidentAnalysis(
      projectId,
      serviceId,
    );
  }

  // Retrieve recovery actions for accessible incidents.
  async findRecoveryAction(
    user: AuthenticatedUser,
    projectId: string,
    incidentId: string,
  ) {
    const incident = await this.repository.findRecoveryAction(
      user,
      projectId,
      incidentId,
    );

    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    return {
      incidentId: incident.id,
      recoveryAction: incident.recoveryAction,
      canManage:
        user.role === UserRole.ADMIN ||
        (
          user.role === UserRole.OWNER &&
          incident.service.project.ownerId === user.id
        ),
    };
  }

  // Enforce permissions and valid state transitions.
  async decideRecoveryAction(
    user: AuthenticatedUser,
    projectId: string,
    incidentId: string,
    decision: 'APPROVED' | 'REJECTED',
  ) {
    if (
      user.role !== UserRole.ADMIN &&
      user.role !== UserRole.OWNER
    ) {
      throw new ForbiddenException();
    }

    const result = await this.repository.decideRecoveryAction(
      user,
      projectId,
      incidentId,
      decision,
    );

    if (result === 'not_found') {
      throw new NotFoundException('Recovery action not found');
    }

    if (result === 'conflict') {
      throw new ConflictException(
        'Recovery action can no longer be decided',
      );
    }

    return {
      incidentId,
      status: decision,
    };
  }
}
