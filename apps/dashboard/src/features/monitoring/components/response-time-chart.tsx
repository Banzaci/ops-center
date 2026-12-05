import type { HealthCheckResult } from "@/features/monitoring/monitoring.types";

type Props = {
  history: HealthCheckResult[];
};

// Visualize check durations in chronological order.
export function ResponseTimeChart({ history }: Props) {
  if (!history.length) {
    return null;
  }

  const results = [...history].reverse();

  const width = 600;
  const height = 180;
  const padding = 25;

  const max = Math.max(
    1,
    ...results.map((result) => result.durationMs),
  );

  const points = results.map((result, index) => ({
    x: padding +
      (index / Math.max(results.length - 1, 1)) *
      (width - padding * 2),
    y: height - padding -
      (result.durationMs / max) *
      (height - padding * 2),
    result,
  }));

  return (
    <div className="rounded-xl border bg-card p-4">
      <h4 className="mb-4 text-sm font-semibold">
        Check duration
      </h4>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        role="img"
        aria-label="Health check duration history"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((level) => {
          const y = padding +
            level * (height - padding * 2);

          return (
            <line
              key={level}
              x1={padding}
              x2={width - padding}
              y1={y}
              y2={y}
              className="stroke-border"
              strokeDasharray="4 4"
            />
          );
        })}

        <polyline
          points={points
            .map(({ x, y }) => `${x},${y}`)
            .join(" ")}
          fill="none"
          className="stroke-primary"
          strokeWidth={2}
          strokeLinejoin="round"
        />

        {points.map(({ x, y, result }) => (
          <circle
            key={result.id}
            cx={x}
            cy={y}
            r={3}
            className={
              result.status === "SUCCESS"
                ? "fill-success"
                : "fill-destructive"
            }
          >
            <title>
              {`${result.durationMs} ms · ${result.status}`}
            </title>
          </circle>
        ))}
      </svg>

      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Oldest check</span>
        <span>Latest check</span>
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        Scale: 0–{max} ms
      </p>
    </div>
  );
}