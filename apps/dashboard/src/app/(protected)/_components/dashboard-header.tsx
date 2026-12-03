"use client";

import { CircleUserRound } from "lucide-react";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { LogoutButton } from "@/features/auth/components/logout-button";

// Display the authenticated user's navigation header.
export function DashboardHeader() {
  const { data: user, isPending, isError } = useCurrentUser();

  return (
    <header className="flex h-16 items-center justify-between border-b px-4">
      <div className="flex items-center gap-3">
        <SidebarTrigger />
        <span className="font-medium">Workspace</span>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <CircleUserRound className="size-5" />

          <span className="text-sm text-muted-foreground">
            {isPending
              ? "Loading..."
              : isError
                ? "Session unavailable"
                : user?.role}
          </span>
        </div>

        <LogoutButton />
      </div>
    </header>
  );
}