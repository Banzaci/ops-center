import type { z } from "zod";
import type { aiAnalysisSchema } from "./ai.schemas";

export type AiAnalysis = z.infer<typeof aiAnalysisSchema>;