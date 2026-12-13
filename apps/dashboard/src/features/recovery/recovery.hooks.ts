import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getRecoveryAction,
  runRecoveryCommand,
} from "./recovery.api";

import type { RecoveryCommand } from "./recovery.types";

function recoveryKey(
  projectId: string,
  incidentId: string,
) {
  return ["recovery", projectId, incidentId] as const;
}

// Retrieve the current recovery state.
export function useRecoveryAction(
  projectId: string,
  incidentId: string,
) {
  return useQuery({
    queryKey: recoveryKey(projectId, incidentId),
    queryFn: () =>
      getRecoveryAction(projectId, incidentId),
    enabled: Boolean(projectId && incidentId),
    retry: false,
  });
}

// Refresh the recovery state after a command.
export function useRecoveryCommand(
  projectId: string,
  incidentId: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (command: RecoveryCommand) =>
      runRecoveryCommand(projectId, incidentId, command),

    onSettled: async (_data, _error, command) => {
      await queryClient.invalidateQueries({
        queryKey: recoveryKey(projectId, incidentId),
      });

      // Refresh incidents after a recovery execution.
      if (command === "execute") {
        await queryClient.invalidateQueries({
          queryKey: ["projects", projectId, "incidents"],
        });
      }
    },

    retry: false,
  });
}