import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteProject } from "@/features/projects/projects.api";
import { projectsQueryKey } from "@/features/projects/hooks/use-projects";

// Delete a project and refresh cached projects.
export function useDeleteProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteProject,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: projectsQueryKey,
      }),
  });
}