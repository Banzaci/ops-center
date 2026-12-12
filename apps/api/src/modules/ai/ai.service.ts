
import {
  BadGatewayException,
  NotFoundException,
  Inject,
  Injectable,
  Logger,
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

type ToolExecution =
  | { status: 'not_called' }
  | { status: 'completed'; records: number }
  | { status: 'unavailable' };

type MonitoringData = Awaited<
  ReturnType<MonitoringService['getServiceMonitoring']>
>;

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly monitoring: MonitoringService,
    private readonly incidents: IncidentsService,
    private readonly logs: LogsService,
    @Inject(AI_PROVIDER)
    private readonly provider: AiProvider,
  ) {}

  // Analyze a service requested by an authenticated user.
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

    return this.analyzeMonitoring(monitoring, {
      getRecentIncidents: () =>
        this.incidents.findByService(
          user,
          projectId,
          serviceId,
        ),

      getRecentLogs: () =>
        this.logs.findByService(
          user,
          projectId,
          serviceId,
        ),
    });
  }

  // Analyze an incident without an authenticated user.
  async analyzeIncident(
    incidentId: string,
    serviceId: string,
  ) {
    // Verify that the incident belongs to this service.
    const target = await this.incidents.findAnalysisTarget(
      incidentId,
      serviceId,
    );

    if (!target) {
      throw new NotFoundException('Incident not found');
    }

    const projectId = target.service.projectId;

    const monitoring =
      await this.monitoring.getServiceMonitoringForIncident(
        projectId,
        target.serviceId,
      );

    return this.analyzeMonitoring(monitoring, {
      getRecentIncidents: () =>
        this.incidents.findForIncidentAnalysis(
          projectId,
          target.serviceId,
        ),

      getRecentLogs: () =>
        this.logs.findForIncidentAnalysis(
          target.serviceId,
        ),
    });
  }

  // Share analysis logic between manual and automatic requests.
  private async analyzeMonitoring(
    monitoring: MonitoringData,
    evidenceTools: AiTools,
  ) {
    const startedAt = Date.now();

    this.logger.log(
      `Starting AI analysis using ${this.provider.name}`,
    );

    const context: AnalysisContext = {
      serviceId: monitoring.serviceId,
      status: monitoring.monitoringEnabled
        ? monitoring.history[0]?.status ?? 'UNKNOWN'
        : 'DISABLED',
      successRate: monitoring.successRate,
      averageDurationMs: monitoring.averageDurationMs,
      totalChecks: monitoring.totalChecks,
      failedChecks: monitoring.failedChecks,
    };

    const toolExecutions: Record<
      keyof AiTools,
      ToolExecution
    > = {
      getRecentIncidents: { status: 'not_called' },
      getRecentLogs: { status: 'not_called' },
    };

    const tools: AiTools = {
      getRecentIncidents: async () => {
        this.logger.log(
          'Executing tool: getRecentIncidents',
        );

        const incidents =
          await evidenceTools.getRecentIncidents();

        toolExecutions.getRecentIncidents = {
          status: 'completed',
          records: incidents.length,
        };

        return incidents;
      },

      getRecentLogs: async () => {
        this.logger.log(
          'Executing tool: getRecentLogs',
        );

        try {
          const logs = await evidenceTools.getRecentLogs();

          toolExecutions.getRecentLogs =
            logs === null
              ? { status: 'unavailable' }
              : {
                  status: 'completed',
                  records: logs.length,
                };

          return logs;
        } catch (error) {
          if (error instanceof BadGatewayException) {
            toolExecutions.getRecentLogs = {
              status: 'unavailable',
            };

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

    this.logger.log(
      `AI analysis completed in ${Date.now() - startedAt} ms`,
    );

    return {
      provider: this.provider.name,
      context,
      analysis,
      toolExecutions,
      analyzedAt: new Date().toISOString(),
    };
  }
}
