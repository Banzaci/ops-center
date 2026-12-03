"use client";

import { useState, type FormEvent } from "react";
import { Settings2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { TextField } from "@/components/custom/text-field";
import { updateMonitoringSchema } from "@/features/services/services.schemas";
import { useUpdateMonitoring } from "@/features/services/hooks/use-update-monitoring";
import type { Service } from "@/features/services/services.types";

type Props = {
  service: Service;
};

// Configure HTTP monitoring for a service.
export function MonitoringForm({ service }: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState<string>();

  const mutation = useUpdateMonitoring(service.projectId);

  // Reset errors and open the configuration form.
  function startEditing() {
    mutation.reset();
    setError(undefined);
    setIsEditing(true);
  }

  // Validate and save monitoring settings.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    mutation.reset();
    setError(undefined);

    const result = updateMonitoringSchema.safeParse({
      healthCheckUrl: formData.get("healthCheckUrl"),
      intervalSeconds: Number(formData.get("intervalSeconds")),
      timeoutMs: Number(formData.get("timeoutMs")),
      expectedStatusCode: Number(formData.get("expectedStatusCode")),
      monitoringEnabled: formData.has("monitoringEnabled"),
    });

    if (!result.success) {
      setError(result.error.issues[0]?.message);
      return;
    }

    mutation.mutate(
      {
        serviceId: service.id,
        input: result.data,
      },
      {
        onSuccess: () => setIsEditing(false),
      },
    );
  }

  if (!isEditing) {
    return (
      <Button
        variant="outline"
        className="w-full"
        onClick={startEditing}
      >
        <Settings2 className="size-4" />
        Configure monitoring
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset
        disabled={mutation.isPending}
        className="space-y-4 border-t pt-4"
      >
        <TextField
          id={`health-url-${service.id}`}
          name="healthCheckUrl"
          label="Health check URL"
          type="url"
          defaultValue={service.healthCheckUrl ?? ""}
          placeholder="https://api.example.com/health"
        />

        <TextField
          id={`interval-${service.id}`}
          name="intervalSeconds"
          label="Interval (seconds)"
          type="number"
          defaultValue={String(service.intervalSeconds)}
        />

        <TextField
          id={`timeout-${service.id}`}
          name="timeoutMs"
          label="Timeout (milliseconds)"
          type="number"
          defaultValue={String(service.timeoutMs)}
        />

        <TextField
          id={`status-code-${service.id}`}
          name="expectedStatusCode"
          label="Expected HTTP status code"
          type="number"
          defaultValue={String(service.expectedStatusCode)}
        />

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="monitoringEnabled"
            defaultChecked={service.monitoringEnabled}
            className="size-4 accent-primary"
          />
          Enable monitoring
        </label>

        {(error || mutation.isError) && (
          <p role="alert" className="text-sm text-destructive">
            {error ?? mutation.error?.message}
          </p>
        )}

        <div className="flex gap-2">
          <Button type="submit">
            {mutation.isPending ? "Saving..." : "Save"}
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setIsEditing(false)}
          >
            Cancel
          </Button>
        </div>
      </fieldset>
    </form>
  );
}