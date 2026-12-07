import { HealthCheckStatus } from "../../../infrastructure/database/generated/prisma/enums.js";
import { AiTools } from "../ai.tools.js";

export const AI_PROVIDER = Symbol('AI_PROVIDER');

export type AnalysisStatus =
  | HealthCheckStatus
  | 'UNKNOWN'
  | 'DISABLED';

export type AnalysisContext = {
  serviceId: string;
  status: AnalysisStatus;
  successRate: number | null;
  averageDurationMs: number | null;
  totalChecks: number;
  failedChecks: number;
};

export type AiAnalysis = {
  summary: string;
  recommendations: string[];
  evidence: {
    incidentsReviewed: number;
    openIncidents: number;
    logsReviewed: number | null;
    failedChecksInLogs: number | null;
  };
};

export interface AiProvider {
  readonly name: string;

  analyze(
    context: AnalysisContext,
    tools: AiTools,
  ): Promise<AiAnalysis>;
}