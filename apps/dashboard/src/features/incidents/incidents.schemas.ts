import { z } from "zod";
import { healthCheckStatusSchema } from "@/features/monitoring/monitoring.schemas";

export const incidentSchema = z.object({
  id: z.uuid(),
  serviceId: z.uuid(),
  initialStatus: healthCheckStatusSchema,
  lastStatus: healthCheckStatusSchema,
  failureCount: z.number().int(),
  openedAt: z.iso.datetime(),
  lastFailureAt: z.iso.datetime(),
  resolvedAt: z.iso.datetime().nullable(),
  service: z.object({
    id: z.uuid(),
    name: z.string(),
  }),
});

export const incidentsSchema = z.array(incidentSchema);