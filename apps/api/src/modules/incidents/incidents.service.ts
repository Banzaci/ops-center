import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { IncidentsRepository } from './incidents.repository.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';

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
  findAnalysisTarget(incidentId: string, serviceId: string) {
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
  findForIncidentAnalysis(projectId: string,serviceId: string) {
    return this.repository.findForIncidentAnalysis(
      projectId,
      serviceId,
    );
  }
}