"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useIncidents } from "../incidents.hooks";

interface Props {
  projectId: string;
}

// Display incident history for the selected project.
export function ProjectIncidents({ projectId }: Props) {
  const { data, isPending, isError } =
    useIncidents(projectId);

  if (isPending) {
    return <p>Loading incidents...</p>;
  }

  if (isError || !data) {
    return (
      <p className="text-sm text-destructive">
        Unable to load incidents.
      </p>
    );
  }

  const active = data.filter(
    (incident) => !incident.resolvedAt,
  );

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          Incidents
        </h2>

        <span className="text-sm text-muted-foreground">
          {active.length} active
        </span>
      </div>

      {data.length === 0 && (
        <div className="rounded-xl border bg-card p-6">
          <p className="text-sm text-muted-foreground">
            No incidents recorded.
          </p>
        </div>
      )}

      {data.map((incident) => {
        const resolved = Boolean(incident.resolvedAt);

        const Icon = resolved
          ? CheckCircle2
          : AlertCircle;

        return (
          <article
            key={incident.id}
            className="rounded-xl border bg-card p-4"
          >
            <div className="flex items-start gap-3">
              <Icon
                className={`size-5 ${
                  resolved
                    ? "text-success"
                    : "text-destructive"
                }`}
              />

              <div className="flex-1 space-y-1">
                <h3 className="font-medium">
                  {incident.service.name}
                </h3>

                <p className="text-sm text-muted-foreground">
                  {incident.lastStatus.replaceAll("_", " ")}
                </p>

                <p className="text-xs text-muted-foreground">
                  {incident.failureCount} failed checks
                </p>

                <p className="text-xs text-muted-foreground">
                  Opened:{" "}
                  {new Date(
                    incident.openedAt,
                  ).toLocaleString()}
                </p>

                {incident.resolvedAt && (
                  <p className="text-xs text-muted-foreground">
                    Resolved:{" "}
                    {new Date(
                      incident.resolvedAt,
                    ).toLocaleString()}
                  </p>
                )}
              </div>

              <span
                className={`text-xs font-medium ${
                  resolved
                    ? "text-success"
                    : "text-destructive"
                }`}
              >
                {resolved ? "Resolved" : "Active"}
              </span>
            </div>
          </article>
        );
      })}
    </section>
  );
}