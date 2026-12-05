import type { z } from "zod";

import type {
  monitoringSchema,
  monitoringStatusSchema,
  healthCheckResultSchema,
} from "./monitoring.schemas";

export type Monitoring = z.infer<typeof monitoringSchema>;

export type MonitoringStatus = z.infer<
  typeof monitoringStatusSchema
>;

export type HealthCheckResult = z.infer<
  typeof healthCheckResultSchema
>;