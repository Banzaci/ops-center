import { useMutation } from "@tanstack/react-query";
import { analyzeService } from "./ai.api";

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