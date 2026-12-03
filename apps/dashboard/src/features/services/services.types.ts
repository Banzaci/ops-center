import type { z } from "zod";

import type {
  serviceSchema,
  serviceTypeSchema,
  createServiceSchema,
  updateMonitoringSchema,
} from "@/features/services/services.schemas";

export type Service = z.infer<typeof serviceSchema>;

export type ServiceType = z.infer<typeof serviceTypeSchema>;

export type CreateServiceInput = z.infer<
  typeof createServiceSchema
>;

export type UpdateMonitoringInput = z.infer<
  typeof updateMonitoringSchema
>;