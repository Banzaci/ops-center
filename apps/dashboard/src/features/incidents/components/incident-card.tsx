import { AlertCircle, CheckCircle2 } from "lucide-react";
import { IncidentAnalysis } from "@/features/ai/components/incident-analysis";
import type { useIncidents } from "../incidents.hooks";
import { RecoveryAction } from "@/features/recovery/components/recovery-action";

type Incident = NonNullable<
  ReturnType<typeof useIncidents>["data"]
>[number];

type Props = {
  projectId: string;
  incident: Incident;
};

// Display a single incident and its associated report.
export function IncidentCard({ projectId, incident }: Props) {
  const resolved = Boolean(incident.resolvedAt);
  const Icon = resolved ? CheckCircle2 : AlertCircle;

  const statusColor = resolved
    ? "text-success"
    : "text-destructive";

  return (
    <article className="space-y-4 rounded-xl border bg-card p-4">
      <div className="flex items-start gap-3">
        <Icon className={`size-5 ${statusColor}`} />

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
            Opened: {new Date(incident.openedAt).toLocaleString()}
          </p>

          {incident.resolvedAt && (
            <p className="text-xs text-muted-foreground">
              Resolved: {new Date(incident.resolvedAt).toLocaleString()}
            </p>
          )}
        </div>

        <span className={`text-xs font-medium ${statusColor}`}>
          {resolved ? "Resolved" : "Active"}
        </span>
      </div>

      <IncidentAnalysis
        projectId={projectId}
        incidentId={incident.id}
      />
      <RecoveryAction
        projectId={projectId}
        incidentId={incident.id}
        resolved={resolved}
      />
    </article>
  );
}