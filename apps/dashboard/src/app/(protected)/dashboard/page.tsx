import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";

const metrics = [
  "Projects",
  "Services",
  "Healthy",
  "Incidents",
];

// Render the operations overview.
export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Overview</h1>
        <p className="text-muted-foreground">
          Monitor your systems and infrastructure.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <Card key={metric}>
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">
                {metric}
              </CardTitle>
            </CardHeader>

            <CardContent className="text-3xl font-semibold">
              —
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent incidents</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          No data available.
        </CardContent>
      </Card>
    </div>
  );
}