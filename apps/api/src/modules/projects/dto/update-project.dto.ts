import { z } from 'zod';
import { createProjectSchema } from './create-project.dto.js';

// Reuse name validation to keep project constraints consistent.
export const updateProjectSchema = createProjectSchema.pick({
  name: true,
});

export type UpdateProjectDto = z.infer<typeof updateProjectSchema>;