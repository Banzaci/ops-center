import { useQuery } from "@tanstack/react-query";
import { getServices } from "@/features/services/services.api";

// Generate a project-specific query key.
export function servicesQueryKey(projectId: string) {
  return ["projects", projectId, "services"] as const;
}

// Retrieve services for a specific project.
export function useServices(projectId: string) {
  return useQuery({
    queryKey: servicesQueryKey(projectId),
    queryFn: ({ signal }) => getServices(projectId, signal),
    enabled: Boolean(projectId),
  });
}