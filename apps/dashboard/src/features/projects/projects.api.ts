import { api } from "@/lib/api";

import {
  projectSchema,
  projectsSchema,
} from "@/features/projects/projects.schemas";

import type {
  CreateProjectInput,
  UpdateProjectInput,
} from "@/features/projects/projects.types";

// Retrieve accessible projects.
export async function getProjects(signal?: AbortSignal) {
  const data = await api.get<unknown>("/projects", signal);

  return projectsSchema.parse(data);
}

// Retrieve a single project.
export async function getProject(
  id: string,
  signal?: AbortSignal,
) {
  const data = await api.get<unknown>(
    `/projects/${id}`,
    signal,
  );

  return projectSchema.parse(data);
}

// Register a new project.
export async function createProject(input: CreateProjectInput) {
  const data = await api.post<unknown>("/projects", input);

  return projectSchema.parse(data);
}

// Modify an existing project.
export async function updateProject(
  id: string,
  input: UpdateProjectInput,
) {
  const data = await api.patch<unknown>(
    `/projects/${id}`,
    input,
  );

  return projectSchema.parse(data);
}

// Remove an existing project.
export function deleteProject(id: string) {
  return api.delete(`/projects/${id}`);
}