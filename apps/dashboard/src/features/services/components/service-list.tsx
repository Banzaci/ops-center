"use client";

import { Server, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useServices } from "@/features/services/hooks/use-services";
import { ServiceCard } from "@/features/services/components/service-card";
import { EmptyState } from "@/components/custom/empty-state";

type Props = {
  projectId: string;
  canManage: boolean;
};

// Display project services and handle query states.
export function ServiceList({ projectId, canManage }: Props) {
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useServices(projectId);

  if (isPending) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Loading services...
      </p>
    );
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="space-y-4">
          <p role="alert" className="text-sm text-destructive">
            {error.message}
          </p>

          <Button
            variant="outline"
            disabled={isFetching}
            onClick={() => refetch()}
          >
            <RefreshCw className="size-4" />
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!data.length) {
    return (
      <EmptyState
        title="No services yet"
        description="No services have been registered for this project."
        icon={<Server className="size-7" />}
      />
    );
  }

  return (
    <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {data.map((service) => (
        <ServiceCard
          key={service.id}
          service={service}
          canManage={canManage}
        />
      ))}
    </div>
  );
}