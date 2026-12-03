import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createProject } from "@/features/projects/projects.api";
import { projectsQueryKey } from "@/features/projects/hooks/use-projects";

// Create a project and invalidate cached projects.
export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createProject,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: projectsQueryKey,
      }),
  });
}