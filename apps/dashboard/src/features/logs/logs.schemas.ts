import { z } from "zod";
import { healthCheckStatusSchema } from "@/features/monitoring/monitoring.schemas";

export const serviceLogSchema = z.object({
  timestamp: z.iso.datetime(),
  event: z.literal("health_check_completed"),
  serviceId: z.uuid(),
  status: healthCheckStatusSchema,
  statusCode: z.number().int().nullable(),
  durationMs: z.number().int().nonnegative(),
});

export const serviceLogsSchema = z.array(serviceLogSchema);