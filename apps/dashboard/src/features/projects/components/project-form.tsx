"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TextField } from "@/components/custom/text-field";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useCreateProject } from "@/features/projects/hooks/use-create-project";
import { createProjectSchema } from "@/features/projects/projects.schemas";

// Render the project registration form.
export function ProjectForm() {
  const { data: user } = useCurrentUser();
  const mutation = useCreateProject();
  const [error, setError] = useState<string>();

  // Validate and submit project data.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    mutation.reset();
    setError(undefined);

    const result = createProjectSchema.safeParse({
      name: formData.get("name"),
    });

    if (!result.success) {
      setError(result.error.issues[0]?.message);
      return;
    }

    mutation.mutate(result.data, {
      onSuccess: () => form.reset(),
    });
  }

  if (user?.role !== "ADMIN" && user?.role !== "OWNER") {
    return null;
  }

  return (
    <Card>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <h2 className="font-semibold">Create project</h2>

          <TextField
            id="project-name"
            name="name"
            label="Project name"
            placeholder="My project"
            error={error}
            disabled={mutation.isPending}
          />

          {mutation.isError && (
            <p role="alert" className="text-sm text-destructive">
              {mutation.error.message}
            </p>
          )}

          {mutation.isSuccess && (
            <p role="status" className="text-sm text-green-600">
              Project created successfully.
            </p>
          )}

          <Button type="submit" disabled={mutation.isPending}>
            <Plus className="size-4" />
            {mutation.isPending ? "Creating..." : "Create project"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}