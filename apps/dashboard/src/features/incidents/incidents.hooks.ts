import { useQuery } from "@tanstack/react-query";
import { getIncidents } from "./incidents.api";

// Refresh project incidents automatically.
export function useIncidents(projectId: string) {
  return useQuery({
    queryKey: ["projects", projectId, "incidents"],
    queryFn: ({ signal }) =>
      getIncidents(projectId, signal),
    refetchInterval: 15_000,
  });
}