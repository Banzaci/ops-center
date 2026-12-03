import Link from "next/link";
import { Activity } from "lucide-react";

// Provide an entry point for authentication.
export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-lg space-y-8 text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <Activity className="size-8" />
        </div>

        <div className="space-y-3">
          <h1 className="text-4xl font-bold tracking-tight">
            Ops Center
          </h1>

          <p className="text-lg text-muted-foreground">
            AI-powered operations and infrastructure monitoring.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/login"
            className="rounded-lg bg-primary px-8 py-3 font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Sign in
          </Link>

          <Link
            href="/register"
            className="rounded-lg border px-8 py-3 font-medium transition-colors hover:bg-muted"
          >
            Create account
          </Link>
        </div>

        <p className="text-sm text-muted-foreground">
          Monitor. Detect. Analyze. Resolve.
        </p>
      </div>
    </main>
  );
}