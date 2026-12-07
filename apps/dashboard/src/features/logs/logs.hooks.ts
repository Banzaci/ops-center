import { useQuery } from "@tanstack/react-query";
import { getServiceLogs } from "./logs.api";

// Refresh logs while the log viewer is mounted.
export function useServiceLogs(
  projectId: string,
  serviceId: string,
) {
  return useQuery({
    queryKey: [
      "projects",
      projectId,
      "services",
      serviceId,
      "logs",
    ],
    queryFn: ({ signal }) =>
      getServiceLogs(projectId, serviceId, signal),
    refetchInterval: 15_000,
  });
}