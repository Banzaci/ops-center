"use client";

import { Button } from "@/components/ui/button";
import { useLogout } from "@/features/auth/hooks/use-logout";

// Terminate the current session and redirect to login.
export function LogoutButton() {
  const logout = useLogout();

  return (
    <div>
      <Button
        variant="outline"
        disabled={logout.isPending}
        onClick={() =>
          logout.mutate(undefined, {
            onSuccess: () => window.location.replace("/login"),
          })
        }
      >
        Sign out
      </Button>

      {logout.isError && (
        <p role="alert" className="text-destructive text-sm">
          {logout.error.message}
        </p>
      )}
    </div>
  );
}