"use client";

import { FolderKanban, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { useProjects } from "@/features/projects/hooks/use-projects";
import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { ProjectCard } from "@/features/projects/components/project-card";
import { EmptyState } from "@/components/custom/empty-state";

// Display accessible projects and handle query states.
export function ProjectList() {
  const { data: user } = useCurrentUser();

  const { data, isPending, isError, error, refetch, isFetching } =
    useProjects();

  if (isPending) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Loading projects...
      </p>
    );
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="space-y-4">
          <p role="alert" className="text-sm text-destructive">
            {error.message}
          </p>

          <Button
            variant="outline"
            disabled={isFetching}
            onClick={() => refetch()}
          >
            <RefreshCw className="size-4" />
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!data.length) {
    return (
      <EmptyState
        title="No projects yet"
        description="There are no projects available to you."
        icon={<FolderKanban className="size-7" />}
      />
    );
  }

  return (
    <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {data.map((project) => (
        <ProjectCard
          key={project.id}
          project={project}
          canManage={
            user?.role === "ADMIN" ||
            (user?.role === "OWNER" && project.ownerId === user.id)
          }
        />
      ))}
    </div>
  );
}