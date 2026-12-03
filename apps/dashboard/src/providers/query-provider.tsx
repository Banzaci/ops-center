"use client";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createQueryClient } from "@/lib/query-client";

let browserQueryClient: QueryClient | undefined;

// Isolate server caches and reuse the browser cache.
function getQueryClient() {
  if (typeof window === "undefined") {
    return createQueryClient();
  }

  return (browserQueryClient ??= createQueryClient());
}

// Provide React Query to descendant components.
export function QueryProvider({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      {children}
    </QueryClientProvider>
  );
}