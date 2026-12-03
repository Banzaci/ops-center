import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateMonitoring } from "@/features/services/services.api";
import { servicesQueryKey } from "@/features/services/hooks/use-services";
import type { UpdateMonitoringInput } from "@/features/services/services.types";

type UpdateMonitoringVariables = {
  serviceId: string;
  input: UpdateMonitoringInput;
};

// Update monitoring and refresh the project cache.
export function useUpdateMonitoring(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ serviceId, input }: UpdateMonitoringVariables) =>
      updateMonitoring(projectId, serviceId, input),

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: servicesQueryKey(projectId),
      }),
  });
}