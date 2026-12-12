import { api } from "@/lib/api";

import {
  aiAnalysisSchema,
  incidentAnalysisSchema,
} from "./ai.schemas";

import type {
  AiAnalysis,
  IncidentAnalysis,
} from "./ai.types";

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

// Retrieve a previously stored incident analysis.
export async function getIncidentAnalysis(
  projectId: string,
  incidentId: string,
): Promise<IncidentAnalysis> {
  const response = await api.get<unknown>(
    `/projects/${projectId}/incidents/${incidentId}/analysis`,
  );

  return incidentAnalysisSchema.parse(response);
}