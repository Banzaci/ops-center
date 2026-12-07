import { api } from "@/lib/api";
import { aiAnalysisSchema } from "./ai.schemas";
import type { AiAnalysis } from "./ai.types";

// Request and validate operational AI analysis.
export async function analyzeService(
  projectId: string,
  serviceId: string,
): Promise<AiAnalysis> {
  const response = await api.post<unknown>(
    `/projects/${projectId}/services/${serviceId}/analysis`,
    {},
  );

  return aiAnalysisSchema.parse(response);
}