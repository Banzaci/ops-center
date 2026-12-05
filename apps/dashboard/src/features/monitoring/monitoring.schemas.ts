import { z } from "zod";

export const healthCheckStatusSchema = z.enum([
  "SUCCESS",
  "HTTP_STATUS_MISMATCH",
  "TIMEOUT",
  "NETWORK_ERROR",
  "SECURITY_BLOCKED",
  "INTERNAL_ERROR",
]);

export const monitoringStatusSchema = z.union([
  healthCheckStatusSchema,
  z.enum(["UNKNOWN", "DISABLED"]),
]);

export const healthCheckResultSchema = z.object({
  id: z.uuid(),
  serviceId: z.uuid(),
  status: healthCheckStatusSchema,
  statusCode: z.number().int().nullable(),
  expectedStatusCode: z.number().int(),
  durationMs: z.number().int(),
  checkedAt: z.iso.datetime(),
});

export const monitoringSchema = z.object({
  serviceId: z.uuid(),
  name: z.string(),
  monitoringEnabled: z.boolean(),
  intervalSeconds: z.number().int(),
  status: monitoringStatusSchema,
  lastCheckedAt: z.iso.datetime().nullable(),
  totalChecks: z.number().int(),
  successfulChecks: z.number().int(),
  failedChecks: z.number().int(),
  averageDurationMs: z.number().nullable(),
  successRate: z.number().nullable(),
  history: z.array(healthCheckResultSchema),
});