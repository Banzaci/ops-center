import { z } from "zod";

export const recoveryStatusSchema = z.enum([
  "PENDING",
  "APPROVED",
  "REJECTED",
  "EXECUTING",
  "SUCCEEDED",
  "FAILED",
]);

export const recoveryActionSchema = z.object({
  incidentId: z.uuid(),
  type: z.literal("RECHECK_SERVICE"),
  status: recoveryStatusSchema,
  reason: z.string(),
  createdAt: z.iso.datetime(),
  decidedAt: z.iso.datetime().nullable(),
  decidedById: z.uuid().nullable(),
  finishedAt: z.iso.datetime().nullable(),
  failureReason: z.string().nullable(),
  resultStatus: z.enum([
    "SUCCESS",
    "TIMEOUT",
    "NETWORK_ERROR",
    "HTTP_STATUS_MISMATCH",
    "SECURITY_BLOCKED",
    "INTERNAL_ERROR",
  ]).nullable(),
});

export const recoveryResponseSchema = z.object({
  incidentId: z.uuid(),
  recoveryAction: recoveryActionSchema.nullable(),
  canManage: z.boolean(),
});

export const recoveryDecisionSchema = z.object({
  incidentId: z.uuid(),
  status: z.enum(["APPROVED", "REJECTED"]),
});