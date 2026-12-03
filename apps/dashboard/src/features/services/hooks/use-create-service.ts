import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createService } from "@/features/services/services.api";
import { servicesQueryKey } from "@/features/services/hooks/use-services";
import type { CreateServiceInput } from "@/features/services/services.types";

// Create a service and refresh the project cache.
export function useCreateService(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateServiceInput) =>
      createService(projectId, input),

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: servicesQueryKey(projectId),
      }),
  });
}