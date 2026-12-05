import type { z } from "zod";
import type { incidentSchema } from "./incidents.schemas";

export type Incident = z.infer<typeof incidentSchema>;