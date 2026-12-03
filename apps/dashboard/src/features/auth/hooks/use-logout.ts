"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { logoutAccount } from "@/features/auth/auth.api";

// Terminate the session and remove cached user data.
export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logoutAccount,
    onSuccess: () => queryClient.clear(),
  });
}