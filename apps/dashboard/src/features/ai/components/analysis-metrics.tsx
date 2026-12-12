type Props = {
  title: string;
  metrics: Record<string, string | number>;
};

// Reuse metric presentation across analysis reports.
export function AnalysisMetrics({ title, metrics }: Props) {
  return (
    <div className="space-y-2">
      <h4 className="text-sm font-medium">{title}</h4>

      <div className="grid grid-cols-2 gap-3">
        {Object.entries(metrics).map(([label, value]) => (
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
  );
}