import { api } from "@/lib/api";
import { serviceLogsSchema } from "./logs.schemas";

// Retrieve and validate monitoring logs.
export async function getServiceLogs(
  projectId: string,
  serviceId: string,
  signal?: AbortSignal,
) {
  const data = await api.get<unknown>(
    `/projects/${projectId}/services/${serviceId}/logs`,
    signal,
  );

  return serviceLogsSchema.parse(data);
}