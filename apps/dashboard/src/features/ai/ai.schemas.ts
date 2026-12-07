import { z } from "zod";

export const aiAnalysisSchema = z.object({
  provider: z.enum(["mock", "ollama"]),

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

  analyzedAt: z.iso.datetime(),
});