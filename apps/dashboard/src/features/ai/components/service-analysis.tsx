"use client";

import { useAnalyzeService } from "../ai.hooks";
import { AiAnalysisReport } from "./ai-analysis-report";

type Props = {
  projectId: string;
  serviceId: string;
};

// Manage on-demand analysis without duplicating presentation.
export function ServiceAnalysis({ projectId, serviceId }: Props) {
  const { mutate, data, isPending, isError } =
    useAnalyzeService(projectId, serviceId);

  return (
    <section className="space-y-4 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-4">
        <h3 className="font-semibold">AI Analysis</h3>

        <button
          type="button"
          disabled={isPending}
          onClick={() => mutate()}
          className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50"
        >
          {isPending ? "Analyzing..." : "Analyze service"}
        </button>
      </div>

      {isPending && (
        <p className="text-sm text-muted-foreground" role="status">
          Reviewing monitoring data, incidents and logs...
        </p>
      )}

      {isError && (
        <p className="text-sm text-destructive" role="alert">
          Unable to analyze this service. Please try again.
        </p>
      )}

      {data && <AiAnalysisReport data={data} />}
    </section>
  );
}