"use client";

import { CircleUserRound } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";

// Display the authenticated user's navigation header.
export function DashboardHeader() {
  const { data: user, isPending, isError } = useCurrentUser();

  return (
    <header className="flex min-h-16 items-center justify-between gap-3 border-b bg-card px-4 md:px-6">
      <div className="flex items-center gap-4">
        <SidebarTrigger />

        <div className="hidden h-6 w-px bg-border sm:block" />

        <span className="hidden text-sm font-medium sm:block">
          Workspace
        </span>
      </div>

      <div className="flex items-center gap-3">
        <ThemeToggle />

        <div className="hidden h-8 w-px bg-border sm:block" />

        <div className="hidden items-center gap-3 sm:flex">
          <div className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CircleUserRound className="size-5" />
          </div>

          <div>
            <p className="text-xs text-muted-foreground">
              Account
            </p>

            <p className="text-sm font-medium">
              {isPending
                ? "Loading..."
                : isError
                  ? "Session unavailable"
                  : user?.role}
            </p>
          </div>
        </div>

        <LogoutButton />
      </div>
    </header>
  );
}