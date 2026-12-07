import type { HealthCheckStatus } from '../../infrastructure/database/generated/prisma/enums.js';

export type IncidentEvidence = {
  lastStatus: HealthCheckStatus;
  failureCount: number;
  openedAt: Date;
  resolvedAt: Date | null;
};

export type LogEvidence = {
  timestamp: string;
  status: HealthCheckStatus;
  statusCode: number | null;
  durationMs: number;
};

export interface AiTools {
  getRecentIncidents(): Promise<IncidentEvidence[]>;
  getRecentLogs(): Promise<LogEvidence[] | null>;
}