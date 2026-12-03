import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateProject } from "@/features/projects/projects.api";
import { projectsQueryKey } from "@/features/projects/hooks/use-projects";
import type { UpdateProjectInput } from "@/features/projects/projects.types";

type UpdateProjectVariables = {
  id: string;
  input: UpdateProjectInput;
};

// Update a project and refresh cached projects.
export function useUpdateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: UpdateProjectVariables) =>
      updateProject(id, input),

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: projectsQueryKey,
      }),
  });
}