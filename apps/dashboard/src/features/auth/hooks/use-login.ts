"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { loginAccount } from "@/features/auth/auth.api";

// Authenticate the user and clear previous cached data.
export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: loginAccount,
    gcTime: 0,
    onSuccess: () => queryClient.clear(),
  });
}