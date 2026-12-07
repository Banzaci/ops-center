import type { z } from "zod";
import type { serviceLogSchema } from "./logs.schemas";

export type ServiceLog = z.infer<typeof serviceLogSchema>;