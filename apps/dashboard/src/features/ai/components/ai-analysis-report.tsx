import type { AiAnalysis } from "../ai.types";
import { AnalysisMetrics } from "./analysis-metrics";
import { AnalysisTools } from "./analysis-tools";

type Props = {
  data: AiAnalysis;
};

// Shared presentation for manual and automatic analyses.
export function AiAnalysisReport({ data }: Props) {
  const { context, analysis, toolExecutions } = data;

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Provider: {data.provider}
      </p>

      <AnalysisMetrics
        title="Monitoring Context"
        metrics={{
          Status: context.status,
          "Success rate":
            context.successRate === null
              ? "N/A"
              : `${context.successRate}%`,
          "Total checks": context.totalChecks,
          "Failed checks": context.failedChecks,
        }}
      />

      <AnalysisTools tools={toolExecutions} />

      <div className="space-y-2">
        <h4 className="text-sm font-medium">Summary</h4>
        <p className="text-sm">{analysis.summary}</p>
      </div>

      <div className="space-y-2">
        <h4 className="text-sm font-medium">
          Recommendations
        </h4>

        <ul className="list-disc space-y-1 pl-5 text-sm">
          {analysis.recommendations.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      </div>

      <AnalysisMetrics
        title="Evidence"
        metrics={{
          "Incidents reviewed":
            analysis.evidence.incidentsReviewed,
          "Open incidents":
            analysis.evidence.openIncidents,
          "Logs reviewed":
            analysis.evidence.logsReviewed ?? "N/A",
          "Failed checks in logs":
            analysis.evidence.failedChecksInLogs ?? "N/A",
        }}
      />

      <p className="text-xs text-muted-foreground">
        Analyzed: {new Date(data.analyzedAt).toLocaleString()}
      </p>
    </div>
  );
}