import { api } from "@/lib/api";

import {
  serviceSchema,
  servicesSchema,
} from "@/features/services/services.schemas";

import type {
  CreateServiceInput,
  UpdateMonitoringInput,
} from "@/features/services/services.types";

// Retrieve services belonging to a project.
export async function getServices(
  projectId: string,
  signal?: AbortSignal,
) {
  const data = await api.get<unknown>(
    `/projects/${projectId}/services`,
    signal,
  );

  return servicesSchema.parse(data);
}

// Register a service within a project.
export async function createService(
  projectId: string,
  input: CreateServiceInput,
) {
  const data = await api.post<unknown>(
    `/projects/${projectId}/services`,
    input,
  );

  return serviceSchema.parse(data);
}

// Update the HTTP monitoring configuration.
export async function updateMonitoring(
  projectId: string,
  serviceId: string,
  input: UpdateMonitoringInput,
) {
  const data = await api.put<unknown>(
    `/projects/${projectId}/services/${serviceId}/monitoring`,
    input,
  );

  return serviceSchema.parse(data);
}