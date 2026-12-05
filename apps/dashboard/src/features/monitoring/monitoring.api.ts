import { api } from "@/lib/api";
import { monitoringSchema } from "./monitoring.schemas";

// Retrieve and validate monitoring data for a service.
export async function getMonitoring(
  projectId: string,
  serviceId: string,
  signal?: AbortSignal,
) {
  const data = await api.get<unknown>(
    `/projects/${projectId}/services/${serviceId}/monitoring`,
    signal,
  );

  return monitoringSchema.parse(data);
}