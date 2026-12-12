"use client";

import { useAnalyzeService } from "../ai.hooks";

type Props = {
  projectId: string;
  serviceId: string;
};

// Display on-demand AI analysis and supporting evidence.
export function ServiceAnalysis({
  projectId,
  serviceId,
}: Props) {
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

      {data && (
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Provider: {data.provider}
          </p>

          <div className="space-y-2">
            <div className="space-y-2">
              <h4 className="text-sm font-medium">
                Monitoring Context
              </h4>

              <div className="grid grid-cols-2 gap-3">
                {Object.entries({
                  Status: data.context.status,
                  "Success rate": `${data.context.successRate ?? "N/A"}${data.context.successRate === null ? "" : "%"}`,
                  "Total checks": data.context.totalChecks,
                  "Failed checks": data.context.failedChecks,
                }).map(([label, value]) => (
                  <div key={label} className="rounded-md border p-3">
                    <p className="text-xs text-muted-foreground">
                      {label}
                    </p>
                    <p className="text-lg font-semibold">
                      {value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <h4 className="text-sm font-medium">
              AI Tool Execution
            </h4>

            {Object.entries(data.toolExecutions).map(
              ([name, execution]) => (
                <div
                  key={name}
                  className="flex items-center justify-between gap-4 rounded-md border p-3"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-medium">
                      {name}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {execution.status === "completed" &&
                        `${execution.records} records retrieved`}

                      {execution.status === "not_called" &&
                        "Not requested by AI"}

                      {execution.status === "unavailable" &&
                        "Data source unavailable"}
                    </p>
                  </div>

                  <span
                    className={`text-xs font-medium ${
                      execution.status === "completed"
                        ? "text-green-600"
                        : execution.status === "unavailable"
                          ? "text-destructive"
                          : "text-muted-foreground"
                    }`}
                  >
                    {execution.status === "completed" && "Completed"}
                    {execution.status === "not_called" && "Not called"}
                    {execution.status === "unavailable" && "Unavailable"}
                  </span>
                </div>
              ),
            )}
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-medium">Summary</h4>
            <p className="text-sm">
              {data.analysis.summary}
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-medium">
              Recommendations
            </h4>

            <ul className="list-disc space-y-1 pl-5 text-sm">
              {data.analysis.recommendations.map(
                (recommendation, index) => (
                  <li key={index}>{recommendation}</li>
                ),
              )}
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-medium">
              Evidence
            </h4>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">
                  Incidents reviewed
                </p>
                <p className="text-xl font-semibold">
                  {data.analysis.evidence.incidentsReviewed}
                </p>
              </div>

              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">
                  Open incidents
                </p>
                <p className="text-xl font-semibold">
                  {data.analysis.evidence.openIncidents}
                </p>
              </div>

              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">
                  Logs reviewed
                </p>
                <p className="text-xl font-semibold">
                  {data.analysis.evidence.logsReviewed ?? "N/A"}
                </p>
              </div>

              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">
                  Failed checks in logs
                </p>
                <p className="text-xl font-semibold">
                  {data.analysis.evidence.failedChecksInLogs ?? "N/A"}
                </p>
              </div>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Analyzed: {new Date(data.analyzedAt).toLocaleString()}
          </p>
        </div>
      )}
    </section>
  );
}