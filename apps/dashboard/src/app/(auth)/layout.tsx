import type { ReactNode } from "react";
import { Activity } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

// Provide a shared authentication layout.
export default function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-svh flex-col bg-linear-to-br from-primary/10 via-background to-background">
      <header className="flex items-center justify-end p-4 md:p-6">
        <ThemeToggle />
      </header>

      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md space-y-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
              <Activity className="size-8" />
            </div>

            <div>
              <h1 className="text-3xl font-semibold tracking-tight">
                Ops Center
              </h1>

              <p className="mt-1 text-sm text-muted-foreground">
                Infrastructure & Operations Platform
              </p>
            </div>
          </div>

          {children}
        </div>
      </div>

      <footer className="p-6 text-center text-xs text-muted-foreground">
        Ops Center
      </footer>
    </main>
  );
}