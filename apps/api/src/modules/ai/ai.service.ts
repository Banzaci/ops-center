
import {
  BadGatewayException,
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

// Distinguish unused tools, successful execution
// and unavailable evidence.
type ToolExecution =
  | { status: 'not_called' }
  | { status: 'completed'; records: number }
  | { status: 'unavailable' };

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

  // Analyze operational evidence within the user's access scope.
  async analyzeService(
    user: AuthenticatedUser,
    projectId: string,
    serviceId: string,
  ) {
    const startedAt = Date.now();

    this.logger.log(
      `Starting AI analysis using ${this.provider.name}`,
    );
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

    // Keep execution state isolated per analysis request.
    const toolExecutions: Record<
      keyof AiTools,
      ToolExecution
    > = {
      getRecentIncidents: {
        status: 'not_called',
      },
      getRecentLogs: {
        status: 'not_called',
      },
    };

    const tools: AiTools = {
      getRecentIncidents: async () => {
        this.logger.log('Executing tool: getRecentIncidents');
        const incidents = await this.incidents.findByService(
          user,
          projectId,
          serviceId,
        );

        // Record actual execution rather than trusting the AI.
        toolExecutions.getRecentIncidents = {
          status: 'completed',
          records: incidents.length,
        };

        return incidents;
      },

      getRecentLogs: async () => {
        this.logger.log('Executing tool: getRecentLogs');
        try {
          const logs = await this.logs.findByService(
            user,
            projectId,
            serviceId,
          );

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
