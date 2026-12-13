
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

import {
  useRecoveryAction,
  useRecoveryCommand,
} from "../recovery.hooks";

import { RecoveryStatus } from "./recovery-status";
import { RecoveryControls } from "./recovery-controls";

type Props = {
  projectId: string;
  incidentId: string;
  resolved: boolean;
};

// Load recovery information only when requested.
export function RecoveryAction(props: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="space-y-4 border-t pt-4">
      <Button
        variant="outline"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? "Hide recovery" : "View recovery"}
      </Button>

      {expanded && <RecoveryContent {...props} />}
    </div>
  );
}

function RecoveryContent({
  projectId,
  incidentId,
  resolved,
}: Props) {
  const query = useRecoveryAction(projectId, incidentId);

  const command = useRecoveryCommand(
    projectId,
    incidentId,
  );

  if (query.isPending) {
    return <p role="status">Loading recovery action...</p>;
  }

  if (query.isError || !query.data?.recoveryAction) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {query.isError
            ? "Unable to load recovery action."
            : "No recovery action available."}
        </p>

        <Button
          variant="outline"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          Refresh
        </Button>
      </div>
    );
  }

  const action = query.data.recoveryAction;

  return (
    <section className="space-y-4 rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold">Recovery action</h4>
        <RecoveryStatus status={action.status} />
      </div>

      <p className="text-sm">{action.reason}</p>

      <p className="text-xs text-muted-foreground">
        {action.type}
      </p>

      {query.data.canManage && (
        <RecoveryControls
          status={action.status}
          disabled={command.isPending || query.isFetching}
          resolved={resolved}
          onCommand={(value) => command.mutate(value)}
        />
      )}

      {command.isPending && (
        <p role="status" className="text-sm">
          Processing recovery action...
        </p>
      )}

      {command.isError && (
        <p role="alert" className="text-sm text-destructive">
          Unable to complete recovery action.
        </p>
      )}

      {action.resultStatus && (
        <p className="text-sm">
          Health check result: {action.resultStatus}
        </p>
      )}

      {action.failureReason && (
        <p className="text-sm text-destructive">
          {action.failureReason}
        </p>
      )}

      {action.decidedAt && (
        <p className="text-xs text-muted-foreground">
          Decided: {new Date(action.decidedAt).toLocaleString()}
        </p>
      )}

      {action.finishedAt && (
        <p className="text-xs text-muted-foreground">
          Finished: {new Date(action.finishedAt).toLocaleString()}
        </p>
      )}
    </section>
  );
}
