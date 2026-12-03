import { useQuery } from "@tanstack/react-query";
import { getProjects } from "@/features/projects/projects.api";

export const projectsQueryKey = ["projects"] as const;

// Retrieve and cache accessible projects.
export function useProjects() {
  return useQuery({
    queryKey: projectsQueryKey,
    queryFn: ({ signal }) => getProjects(signal),
  });
}