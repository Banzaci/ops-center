"use client";

import { useState, type FormEvent } from "react";
import { FolderKanban, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TextField } from "@/components/custom/text-field";

import { useUpdateProject } from "@/features/projects/hooks/use-update-project";
import { useDeleteProject } from "@/features/projects/hooks/use-delete-project";
import { updateProjectSchema } from "@/features/projects/projects.schemas";
import type { Project } from "@/features/projects/projects.types";

type Props = {
  project: Project;
  canManage: boolean;
};

// Display a project with optional management actions.
export function ProjectCard({ project, canManage }: Props) {
  const update = useUpdateProject();
  const remove = useDeleteProject();

  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string>();

  const isPending = update.isPending || remove.isPending;

  // Open the project editor.
  function startEditing() {
    update.reset();
    remove.reset();
    setError(undefined);
    setConfirmDelete(false);
    setIsEditing(true);
  }

  // Validate and update the project name.
  function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError(undefined);
    update.reset();

    const formData = new FormData(event.currentTarget);

    const result = updateProjectSchema.safeParse({
      name: formData.get("name"),
    });

    if (!result.success) {
      setError(result.error.issues[0]?.message);
      return;
    }

    update.mutate(
      { id: project.id, input: result.data },
      {
        onSuccess: () => setIsEditing(false),
      },
    );
  }

  // Open the deletion confirmation.
  function startDelete() {
    update.reset();
    remove.reset();
    setIsEditing(false);
    setConfirmDelete(true);
  }

  // Remove the confirmed project.
  function handleDelete() {
    remove.mutate(project.id);
  }

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <FolderKanban className="size-6" />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-semibold">
              <Link
                href={`/projects/${project.id}`}
                className="transition-colors hover:text-primary hover:underline"
              >
                {project.name}
              </Link>
            </h2>

            <p className="text-xs text-muted-foreground">
              Infrastructure project
            </p>
          </div>
        </div>

        <div className="space-y-2 border-t pt-4 text-xs text-muted-foreground">
          <div className="flex justify-between">
            <span>Created</span>
            <span>{project.createdAt.slice(0, 10)}</span>
          </div>

          <div className="flex justify-between">
            <span>Updated</span>
            <span>{project.updatedAt.slice(0, 10)}</span>
          </div>
        </div>

        {canManage && !isEditing && !confirmDelete && (
          <div className="flex gap-2 border-t pt-4">
            <Button
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={startEditing}
            >
              <Pencil className="size-4" />
              Edit
            </Button>

            <Button
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={startDelete}
            >
              <Trash2 className="size-4" />
              Delete
            </Button>
          </div>
        )}

        {canManage && isEditing && (
          <form onSubmit={handleUpdate} className="space-y-3">
            <TextField
              id={`project-name-${project.id}`}
              name="name"
              label="Project name"
              defaultValue={project.name}
              error={error}
              disabled={isPending}
            />

            {update.isError && (
              <p role="alert" className="text-sm text-destructive">
                {update.error.message}
              </p>
            )}

            <div className="flex gap-2">
              <Button type="submit" disabled={isPending}>
                {update.isPending ? "Saving..." : "Save"}
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => setIsEditing(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {canManage && confirmDelete && (
          <div className="space-y-3 rounded-lg border border-destructive/30 p-3">
            <p className="text-sm font-medium">
              Delete {project.name}?
            </p>

            <p className="text-xs text-muted-foreground">
              This action cannot be undone.
            </p>

            {remove.isError && (
              <p role="alert" className="text-sm text-destructive">
                {remove.error.message}
              </p>
            )}

            <div className="flex gap-2">
              <Button
                variant="destructive"
                disabled={isPending}
                onClick={handleDelete}
              >
                {remove.isPending ? "Deleting..." : "Delete"}
              </Button>

              <Button
                variant="outline"
                disabled={isPending}
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}