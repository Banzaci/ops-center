import { api } from "@/lib/api";

import {
  recoveryResponseSchema,
  recoveryDecisionSchema,
  recoveryActionSchema,
} from "./recovery.schemas";

import type {
  RecoveryResponse,
  RecoveryCommand,
} from "./recovery.types";

// Retrieve the current recovery action.
export async function getRecoveryAction(
  projectId: string,
  incidentId: string,
): Promise<RecoveryResponse> {
  const response = await api.get<unknown>(
    `/projects/${projectId}/incidents/${incidentId}/recovery`,
  );

  return recoveryResponseSchema.parse(response);
}

// Submit an explicit recovery command.
export async function runRecoveryCommand(
  projectId: string,
  incidentId: string,
  command: RecoveryCommand,
) {
  const response = await api.post<unknown>(
    `/projects/${projectId}/incidents/${incidentId}/recovery/${command}`,
    {},
  );

  return command === "execute"
    ? recoveryActionSchema.parse(response)
    : recoveryDecisionSchema.parse(response);
}