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
  findForIncidentAnalysis(projectId: string,serviceId: string) {
    return this.repository.findForIncidentAnalysis(
      projectId,
      serviceId,
    );
  }
}