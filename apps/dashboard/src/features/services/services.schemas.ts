import { z } from "zod";

export const serviceTypeSchema = z.enum([
  "HTTP",
  "DATABASE",
  "SERVER",
  "OTHER",
]);

export const serviceSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  type: serviceTypeSchema,
  projectId: z.uuid(),
  healthCheckUrl: z.string().nullable(),
  intervalSeconds: z.number().int(),
  timeoutMs: z.number().int(),
  expectedStatusCode: z.number().int(),
  monitoringEnabled: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const servicesSchema = z.array(serviceSchema);

export const createServiceSchema = z.strictObject({
  name: z.string().trim().min(1).max(150),
});

export const updateMonitoringSchema = z.strictObject({
  healthCheckUrl: z.httpUrl(),
  intervalSeconds: z.number().int().min(10).max(3600),
  timeoutMs: z.number().int().min(100).max(30000),
  expectedStatusCode: z.number().int().min(200).max(599),
  monitoringEnabled: z.boolean(),
}).refine(
  (data) => data.timeoutMs < data.intervalSeconds * 1000,
  {
    message: "Timeout must be shorter than the monitoring interval",
    path: ["timeoutMs"],
  },
);