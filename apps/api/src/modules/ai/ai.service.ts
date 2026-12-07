import {
  BadGatewayException,
  Inject,
  Injectable,
} from '@nestjs/common';

import { MonitoringService } from '../monitoring/monitoring.service.js';
import { IncidentsService } from '../incidents/incidents.service.js';
import { LogsService } from '../logs/logs.service.js';

import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import type { AiTools } from './ai.tools.js';

import {
  AI_PROVIDER,
  type AiProvider,
  type AnalysisContext,
} from './providers/ai.provider.js';

@Injectable()
export class AiService {
  constructor(
    private readonly monitoring: MonitoringService,
    private readonly incidents: IncidentsService,
    private readonly logs: LogsService,
    @Inject(AI_PROVIDER)
    private readonly provider: AiProvider,
  ) {}

  // Analyze operational evidence within the user's access scope.
  async analyzeService(
    user: AuthenticatedUser,
    projectId: string,
    serviceId: string,
  ) {
    const monitoring = await this.monitoring.getServiceMonitoring(
      user,
      projectId,
      serviceId,
    );

    const context: AnalysisContext = {
      serviceId,
      status: monitoring.monitoringEnabled
        ? monitoring.history[0]?.status ?? 'UNKNOWN'
        : 'DISABLED',
      successRate: monitoring.successRate,
      averageDurationMs: monitoring.averageDurationMs,
      totalChecks: monitoring.totalChecks,
      failedChecks: monitoring.failedChecks,
    };

    const tools: AiTools = {
      getRecentIncidents: () =>
        this.incidents.findByService(
          user,
          projectId,
          serviceId,
        ),

      getRecentLogs: async () => {
        try {
          return await this.logs.findByService(
            user,
            projectId,
            serviceId,
          );
        } catch (error) {
          if (error instanceof BadGatewayException) {
            return null;
          }

          throw error;
        }
      },
    };

    const analysis = await this.provider.analyze(
      context,
      tools,
    );

    return {
      provider: this.provider.name,
      context,
      analysis,
      analyzedAt: new Date().toISOString(),
    };
  }
}