import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  SidebarProvider,
  SidebarInset,
} from "@/components/ui/sidebar";
import { connection } from "next/server";
import { DashboardSidebar } from "@/app/(protected)/_components/dashboard-sidebar";
import { DashboardHeader } from "@/app/(protected)/_components/dashboard-header";
import { fetchCurrentUser } from "@/lib/server/backend";
import { SESSION_COOKIE } from "@/lib/server/session";

// Verify the session before rendering protected content.
async function ProtectedContent({
  children,
}: {
  children: ReactNode;
}) {
  await connection();

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  const response = await fetchCurrentUser(token); // TODO ASK förklara hur denna fungera samt i backend, är denna säker?

  if (response.status === 401) {
    redirect("/login");
  }

  if (!response.ok) {
    throw new Error("Unable to verify session");
  }

  return (
    <SidebarProvider>
      <DashboardSidebar />

      <SidebarInset>
        <DashboardHeader />

        <div className="min-w-0 flex-1 bg-background p-4 md:p-6 lg:p-8">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

// Provide a loading boundary for session verification.
export default function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ProtectedContent>{children}</ProtectedContent>
    </Suspense>
  );
}