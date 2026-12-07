"use client";

import { useState } from "react";
import { Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useServiceLogs } from "../logs.hooks";

type Props = {
  projectId: string;
  serviceId: string;
};

// Display recent monitoring log entries.
function LogEntries({ projectId, serviceId }: Props) {
  const { data, isPending, isError } = useServiceLogs(
    projectId,
    serviceId,
  );

  if (isPending) {
    return <p>Loading logs...</p>;
  }

  if (isError || !data) {
    return (
      <p className="text-sm text-destructive">
        Unable to load logs.
      </p>
    );
  }

  if (!data.length) {
    return (
      <p className="text-sm text-muted-foreground">
        No logs recorded during the last hour.
      </p>
    );
  }

  return (
    <div className="max-h-80 space-y-2 overflow-y-auto">
      {data.map((log, index) => (
        <div
          key={`${log.timestamp}-${index}`}
          className="rounded-lg border bg-muted/40 p-3"
        >
          <div className="flex flex-wrap justify-between gap-2">
            <span
              className={`text-xs font-medium ${
                log.status === "SUCCESS"
                  ? "text-success"
                  : "text-destructive"
              }`}
            >
              {log.status.replaceAll("_", " ")}
            </span>

            <span className="text-xs text-muted-foreground">
              {new Date(log.timestamp).toLocaleTimeString()}
            </span>
          </div>

          <div className="mt-2 font-mono text-xs">
            HTTP: {log.statusCode ?? "—"} · {log.durationMs} ms
          </div>
        </div>
      ))}
    </div>
  );
}

// Load logs only when the user opens the viewer.
export function ServiceLogs(props: Props) {
  const [open, setOpen] = useState(false);

  return (
    <section className="space-y-3">
      <Button
        variant="outline"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full"
      >
        <Terminal className="size-4" />
        {open ? "Hide logs" : "View logs"}
      </Button>

      {open && <LogEntries {...props} />}
    </section>
  );
}