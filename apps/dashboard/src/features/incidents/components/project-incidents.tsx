"use client";

import { useIncidents } from "../incidents.hooks";
import { IncidentCard } from "./incident-card";

type Props = {
  projectId: string;
};

// Manage incident retrieval and list presentation.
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
        <h2 className="text-lg font-semibold">Incidents</h2>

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

      {data.map((incident) => (
        <IncidentCard
          key={incident.id}
          projectId={projectId}
          incident={incident}
        />
      ))}
    </section>
  );
}