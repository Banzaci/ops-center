import type { z } from "zod";

import type {
  projectSchema,
  createProjectSchema,
  updateProjectSchema,
} from "@/features/projects/projects.schemas";

export type Project = z.infer<typeof projectSchema>;

export type CreateProjectInput = z.infer<
  typeof createProjectSchema
>;

export type UpdateProjectInput = z.infer<
  typeof updateProjectSchema
>;