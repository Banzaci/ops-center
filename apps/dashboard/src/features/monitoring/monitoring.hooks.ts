import { useQuery } from "@tanstack/react-query";
import { getMonitoring } from "./monitoring.api";

// Keep monitoring data refreshed while the dashboard is open.
export function useMonitoring(
  projectId: string,
  serviceId: string,
) {
  return useQuery({
    queryKey: [
      "projects",
      projectId,
      "services",
      serviceId,
      "monitoring",
    ],
    queryFn: ({ signal }) =>
      getMonitoring(projectId, serviceId, signal),
    refetchInterval: 15_000,
  });
}