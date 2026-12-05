"use client";

import {
  Activity,
  Timer,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { ResponseTimeChart } from "@/features/monitoring/components/response-time-chart";
import { useMonitoring } from "../monitoring.hooks";

interface Props {
  projectId: string;
  serviceId: string;
}

// Display monitoring statistics and recent check results.
export function ServiceMonitoring({
  projectId,
  serviceId,
}: Props) {
  const { data, isPending, isError } = useMonitoring(
    projectId,
    serviceId,
  );

  if (isPending) {
    return (
      <p className="text-sm text-muted-foreground">
        Loading monitoring data...
      </p>
    );
  }

  if (isError || !data) {
    return (
      <p className="text-sm text-destructive">
        Unable to load monitoring data.
      </p>
    );
  }

  const metrics = [
    {
      label: "Success rate",
      value: data.successRate === null
        ? "—"
        : `${data.successRate}%`,
      icon: Activity,
    },
    {
      label: "Avg. check duration",
      value: data.averageDurationMs === null
        ? "—"
        : `${data.averageDurationMs} ms`,
      icon: Timer,
    },
    {
      label: "Successful checks",
      value: data.successfulChecks,
      icon: CheckCircle2,
    },
    {
      label: "Failed checks",
      value: data.failedChecks,
      icon: AlertCircle,
    },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">Monitoring</h3>

        <span className="rounded-full border px-3 py-1 text-xs">
          {data.status.replaceAll("_", " ")}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-xl border bg-card p-4"
          >
            <Icon className="mb-3 size-5 text-muted-foreground" />

            <p className="text-xs text-muted-foreground">
              {label}
            </p>

            <p className="mt-1 text-xl font-semibold">
              {value}
            </p>
          </div>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        Based on the latest {data.totalChecks} checks.
      </p>

      <div className="rounded-xl border bg-card p-4">
        <h4 className="mb-3 text-sm font-semibold">
          Recent checks
        </h4>
        <ResponseTimeChart history={data.history} />
        {data.history.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No checks recorded yet.
          </p>
        )}

        <div className="flex flex-wrap gap-1">
          {[...data.history].reverse().map((result) => (
            <div
              key={result.id}
              title={`${result.status} · ${result.durationMs} ms · ${result.checkedAt}`}
              className={`h-8 w-3 rounded-sm ${
                result.status === "SUCCESS"
                  ? "bg-success"
                  : "bg-destructive"
              }`}
            />
          ))}
        </div>

        {data.lastCheckedAt && (
          <p className="mt-3 text-xs text-muted-foreground">
            Last check:{" "}
            {new Date(data.lastCheckedAt).toLocaleString()}
          </p>
        )}
      </div>
    </section>
  );
}