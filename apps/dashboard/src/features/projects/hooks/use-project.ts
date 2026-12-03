import { useQuery } from "@tanstack/react-query";
import { getProject } from "@/features/projects/projects.api";
import { projectsQueryKey } from "@/features/projects/hooks/use-projects";

// Retrieve a single project.
export function useProject(projectId: string) {
  return useQuery({
    queryKey: [...projectsQueryKey, projectId],
    queryFn: ({ signal }) => getProject(projectId, signal),
  });
}