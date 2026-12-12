"use client";

import { useState } from "react";
import { useIncidentAnalysis } from "../ai.hooks";
import { AiAnalysisReport } from "./ai-analysis-report";

type Props = {
  projectId: string;
  incidentId: string;
};

// Fetch the report only when the user expands it.
export function IncidentAnalysis(props: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="space-y-4 border-t pt-4">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
        className="rounded-md border px-3 py-2 text-sm"
      >
        {expanded ? "Hide AI report" : "View AI report"}
      </button>

      {expanded && <IncidentAnalysisContent {...props} />}
    </div>
  );
}

function IncidentAnalysisContent({ projectId, incidentId }: Props) {
  const { data, isPending, isError, refetch, isFetching } =
    useIncidentAnalysis(projectId, incidentId);

  if (isPending) {
    return <p role="status">Loading AI report...</p>;
  }

  if (isError || !data?.analysis) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {isError
            ? "Unable to load AI report."
            : "No AI report available."}
        </p>

        <button
          type="button"
          disabled={isFetching}
          onClick={() => void refetch()}
          className="rounded-md border px-3 py-2 text-sm"
        >
          {isFetching ? "Loading..." : "Refresh"}
        </button>
      </div>
    );
  }

  return <AiAnalysisReport data={data.analysis.report} />;
}