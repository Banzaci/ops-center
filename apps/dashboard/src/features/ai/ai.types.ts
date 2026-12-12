import type { z } from "zod";

import type {
  aiAnalysisSchema,
  incidentAnalysisSchema,
} from "./ai.schemas";

export type AiAnalysis = z.infer<typeof aiAnalysisSchema>;

export type IncidentAnalysis = z.infer<
  typeof incidentAnalysisSchema
>;