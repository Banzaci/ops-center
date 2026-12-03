"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TextField } from "@/components/custom/text-field";
import { useCreateService } from "@/features/services/hooks/use-create-service";
import { createServiceSchema } from "@/features/services/services.schemas";

type Props = {
  projectId: string;
};

// Render the service registration form.
export function ServiceForm({ projectId }: Props) {
  const mutation = useCreateService(projectId);
  const [error, setError] = useState<string>();

  // Validate and register a service.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    mutation.reset();
    setError(undefined);

    const result = createServiceSchema.safeParse({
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

  return (
    <Card>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <h2 className="font-semibold">Register service</h2>

          <TextField
            id="service-name"
            name="name"
            label="Service name"
            placeholder="Backend API"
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
              Service registered successfully.
            </p>
          )}

          <Button type="submit" disabled={mutation.isPending}>
            <Plus className="size-4" />
            {mutation.isPending ? "Registering..." : "Register service"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}