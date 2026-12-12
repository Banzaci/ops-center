import type { AiAnalysis } from "../ai.types";

type Props = {
  tools: AiAnalysis["toolExecutions"];
};

const statusLabels = {
  completed: "Completed",
  not_called: "Not called",
  unavailable: "Unavailable",
};

const statusColors = {
  completed: "text-green-600",
  not_called: "text-muted-foreground",
  unavailable: "text-destructive",
};

// Display which tools the AI used during analysis.
export function AnalysisTools({ tools }: Props) {
  return (
    <div className="space-y-2">
      <h4 className="text-sm font-medium">
        AI Tool Execution
      </h4>

      {Object.entries(tools).map(([name, execution]) => (
        <div
          key={name}
          className="flex items-center justify-between gap-4 rounded-md border p-3"
        >
          <div className="space-y-1">
            <p className="text-sm font-medium">{name}</p>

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
            className={`text-xs font-medium ${statusColors[execution.status]}`}
          >
            {statusLabels[execution.status]}
          </span>
        </div>
      ))}
    </div>
  );
}