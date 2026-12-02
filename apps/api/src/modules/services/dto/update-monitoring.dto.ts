import { z } from 'zod';

export const updateMonitoringSchema = z.strictObject({
  healthCheckUrl: z.httpUrl(),
  intervalSeconds: z.number().int().min(10).max(3600),
  timeoutMs: z.number().int().min(100).max(30000),
  expectedStatusCode: z.number().int().min(200).max(599),
  monitoringEnabled: z.boolean(),
})
// Prevent a check from exceeding its configured interval.
.refine(
  (data) => data.timeoutMs < data.intervalSeconds * 1000,
  {
    message: 'Timeout must be shorter than the monitoring interval',
    path: ['timeoutMs'],
  },
);

export type UpdateMonitoringDto = z.infer<
  typeof updateMonitoringSchema
>;