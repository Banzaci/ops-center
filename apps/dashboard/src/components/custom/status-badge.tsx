import { cn } from "@/lib/utils";

const variants = {
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  destructive: "bg-destructive/10 text-destructive",
  info: "bg-info/10 text-info",
  neutral: "bg-muted text-muted-foreground",
};

type Props = {
  label: string;
  variant?: keyof typeof variants;
};

// Render a semantic status indicator.
export function StatusBadge({
  label,
  variant = "neutral",
}: Props) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        variants[variant],
      )}
    >
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full bg-current"
      />
      {label}
    </span>
  );
}