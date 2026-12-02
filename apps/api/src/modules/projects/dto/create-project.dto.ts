import { z } from 'zod';

// Validate project names before they reach the business layer.
export const createProjectSchema = z.strictObject({
  name: z.string().trim().min(1).max(150),
});

export type CreateProjectDto = z.infer<typeof createProjectSchema>;