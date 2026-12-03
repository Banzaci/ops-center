import { z } from "zod";

export const projectSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  ownerId: z.uuid().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const projectsSchema = z.array(projectSchema);

const projectNameSchema = z.string().trim().min(1).max(150);

export const createProjectSchema = z.strictObject({
  name: projectNameSchema,
});

export const updateProjectSchema = createProjectSchema;