
import { z } from "zod";

// Distinguish unused tools, completed executions
// and unavailable data sources.
const toolExecutionSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("not_called"),
  }),
  z.object({
    status: z.literal("completed"),
    records: z.number().int().nonnegative(),
  }),
  z.object({
    status: z.literal("unavailable"),
  }),
]);

export const aiAnalysisSchema = z.object({
  provider: z.enum(["mock", "ollama", "openai"]),

  context: z.object({
    serviceId: z.uuid(),
    status: z.enum([
      "SUCCESS",
      "TIMEOUT",
      "NETWORK_ERROR",
      "HTTP_STATUS_MISMATCH",
      "SECURITY_BLOCKED",
      "INTERNAL_ERROR",
      "UNKNOWN",
      "DISABLED",
    ]),
    successRate: z.number().nullable(),
    averageDurationMs: z.number().nullable(),
    totalChecks: z.number(),
    failedChecks: z.number(),
  }),

  analysis: z.object({
    summary: z.string(),
    recommendations: z.array(z.string()),

    evidence: z.object({
      incidentsReviewed: z.number(),
      openIncidents: z.number(),
      logsReviewed: z.number().nullable(),
      failedChecksInLogs: z.number().nullable(),
    }),
  }),

  toolExecutions: z.object({
    getRecentIncidents: toolExecutionSchema,
    getRecentLogs: toolExecutionSchema,
  }),

  analyzedAt: z.iso.datetime(),
});

// Validate a stored incident analysis.
export const incidentAnalysisSchema = z.object({
  incidentId: z.uuid(),
  analysis: z.object({
    incidentId: z.uuid(),
    report: aiAnalysisSchema,
    createdAt: z.iso.datetime(),
  }).nullable(),
});