import type { ReactNode } from "react";
import { LogoutButton } from "@/features/auth/components/logout-button";

// Provide a shared layout for authenticated pages.
export default function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between border-b p-4">
        <h1 className="font-semibold">Ops Center</h1>
        <LogoutButton />
      </header>

      <main className="p-6">{children}</main>
    </div>
  );
}