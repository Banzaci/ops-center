import { Server } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/custom/status-badge";
import { MonitoringForm } from "@/features/services/components/monitoring-form";
import type { Service } from "@/features/services/services.types";
import { ServiceMonitoring } from "@/features/monitoring/components/service-monitoring";
import { ServiceLogs } from "@/features/logs/components/service-logs";
import { ServiceAnalysis } from "@/features/ai/components/service-analysis";

type Props = {
  service: Service;
  canManage: boolean;
};

// Display service information and monitoring configuration.
export function ServiceCard({ service, canManage }: Props) {
  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Server className="size-6" />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-semibold">
              {service.name}
            </h3>

            <p className="text-xs text-muted-foreground">
              {service.type}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between border-t pt-4">
          <span className="text-sm text-muted-foreground">
            Monitoring
          </span>

          <StatusBadge
            label={service.monitoringEnabled ? "Enabled" : "Disabled"}
            variant={service.monitoringEnabled ? "info" : "neutral"}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">
              Interval
            </p>
            <p className="mt-1 font-semibold tabular-nums">
              {service.intervalSeconds}s
            </p>
          </div>

          <div className="rounded-lg bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">
              Timeout
            </p>
            <p className="mt-1 font-semibold tabular-nums">
              {service.timeoutMs} ms
            </p>
          </div>

          <div className="col-span-2 rounded-lg bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">
              Expected HTTP status
            </p>
            <p className="mt-1 font-semibold tabular-nums">
              {service.expectedStatusCode}
            </p>
          </div>
        </div>

        {service.healthCheckUrl && (
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">
              Health check endpoint
            </p>

            <p className="break-all rounded-lg border bg-background p-3 font-mono text-xs">
              {service.healthCheckUrl}
            </p>
          </div>
        )}

      {service.type === "HTTP" && (
        <div className="border-t pt-5">
          <ServiceMonitoring
            projectId={service.projectId}
            serviceId={service.id}
          />
        </div>
      )}
      {service.type === "HTTP" && (
        <>
          <ServiceLogs
            projectId={service.projectId}
            serviceId={service.id}
          />
          <ServiceAnalysis
            projectId={service.projectId}
            serviceId={service.id}
          />
        </>
      )}
      {canManage && <MonitoringForm service={service} />}
      </CardContent>
    </Card>
  );
}