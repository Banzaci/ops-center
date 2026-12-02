import { z } from 'zod';

// Reject invalid names and unexpected request properties.
export const createServiceSchema = z.strictObject({
  name: z.string().trim().min(1).max(150),
});

export type CreateServiceDto = z.infer<typeof createServiceSchema>;