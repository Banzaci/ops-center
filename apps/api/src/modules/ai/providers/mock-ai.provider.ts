import { Injectable } from '@nestjs/common';

import type {
  AiProvider,
  AiAnalysis,
  AnalysisContext,
  AnalysisStatus,
} from './ai.provider.js';

import type { AiTools } from '../ai.tools.js';

const analyses: Record<
  AnalysisStatus,
  Omit<AiAnalysis, 'evidence'>
> = {
  SUCCESS: {
    summary: 'The latest health check succeeded.',
    recommendations: [
      'Continue monitoring response times.',
    ],
  },

  TIMEOUT: {
    summary: 'The service did not respond within the configured timeout.',
    recommendations: [
      'Inspect server resource usage.',
      'Check database query performance.',
      'Review application logs.',
    ],
  },

  NETWORK_ERROR: {
    summary: 'A network error prevented the health check.',
    recommendations: [
      'Verify DNS resolution.',
      'Inspect firewall configuration.',
      'Check service availability.',
    ],
  },

  HTTP_STATUS_MISMATCH: {
    summary: 'The service returned an unexpected HTTP status.',
    recommendations: [
      'Review application error logs.',
      'Verify the expected HTTP status.',
      'Inspect recent deployments.',
    ],
  },

  SECURITY_BLOCKED: {
    summary: 'The monitoring security policy blocked the request.',
    recommendations: [
      'Review the configured health check endpoint.',
      'Verify its DNS configuration.',
    ],
  },

  INTERNAL_ERROR: {
    summary: 'The monitoring system encountered an internal error.',
    recommendations: [
      'Inspect monitoring worker logs.',
      'Verify the monitoring infrastructure.',
    ],
  },

  UNKNOWN: {
    summary: 'There is insufficient monitoring data.',
    recommendations: [
      'Wait for the first completed health check.',
    ],
  },

  DISABLED: {
    summary: 'Monitoring is disabled.',
    recommendations: [
      'Enable monitoring if this service should be monitored.',
    ],
  },
};

@Injectable()
export class MockAiProvider implements AiProvider {
  readonly name = 'mock';

  // Analyze operational evidence without external AI calls.
  async analyze(
    context: AnalysisContext,
    tools: AiTools,
  ): Promise<AiAnalysis> {
    const [incidents, logs] = await Promise.all([
      tools.getRecentIncidents(),
      tools.getRecentLogs(),
    ]);

    const analysis = analyses[context.status];

    const openIncidents = incidents.filter(
      (incident) => incident.resolvedAt === null,
    );

    const failedLogs = logs?.filter(
      (log) => log.status !== 'SUCCESS',
    );

    const recommendations = [
      ...analysis.recommendations,
    ];

    if (openIncidents.length > 0) {
      recommendations.push(
        'Investigate the unresolved incident.',
      );
    }

    if (failedLogs?.length) {
      recommendations.push(
        'Compare failed checks with recent incident timestamps.',
      );
    }

    if (logs === null) {
      recommendations.push(
        'Log evidence is unavailable. Verify the logging infrastructure.',
      );
    }

    return {
      summary: analysis.summary,
      recommendations,
      evidence: {
        incidentsReviewed: incidents.length,
        openIncidents: openIncidents.length,
        logsReviewed: logs?.length ?? null,
        failedChecksInLogs: failedLogs?.length ?? null,
      },
    };
  }
}