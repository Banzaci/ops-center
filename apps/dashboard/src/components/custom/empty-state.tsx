import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";

type Props = {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
};

// Render a consistent empty state.
export function EmptyState({
  title,
  description,
  icon,
  action,
}: Props) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
        {icon && (
          <div className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            {icon}
          </div>
        )}

        <h3 className="font-semibold">{title}</h3>

        {description && (
          <p className="max-w-sm text-sm text-muted-foreground">
            {description}
          </p>
        )}

        {action && <div className="mt-2">{action}</div>}
      </CardContent>
    </Card>
  );
}