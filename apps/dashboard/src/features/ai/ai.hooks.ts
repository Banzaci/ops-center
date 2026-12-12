import {
  useMutation,
  useQuery,
} from "@tanstack/react-query";

import {
  analyzeService,
  getIncidentAnalysis,
} from "./ai.api";

// Run AI analysis only when explicitly requested.
export function useAnalyzeService(
  projectId: string,
  serviceId: string,
) {
  return useMutation({
    mutationFn: () => analyzeService(projectId, serviceId),
    retry: false,
  });
}

// Retrieve and cache a stored incident analysis.
export function useIncidentAnalysis(
  projectId: string,
  incidentId: string,
) {
  return useQuery({
    queryKey: [
      "incident-analysis",
      projectId,
      incidentId,
    ],
    queryFn: () =>
      getIncidentAnalysis(projectId, incidentId),
    enabled: Boolean(projectId && incidentId),
    retry: false,
  });
}