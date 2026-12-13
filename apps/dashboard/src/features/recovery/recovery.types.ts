import type { z } from "zod";

import type {
  recoveryActionSchema,
  recoveryResponseSchema,
  recoveryStatusSchema,
} from "./recovery.schemas";

export type RecoveryAction = z.infer<
  typeof recoveryActionSchema
>;

export type RecoveryResponse = z.infer<
  typeof recoveryResponseSchema
>;

export type RecoveryStatus = z.infer<
  typeof recoveryStatusSchema
>;

export type RecoveryCommand =
  | "approve"
  | "reject"
  | "execute";