"use client";

import { useMutation } from "@tanstack/react-query";
import { registerAccount } from "@/features/auth/auth.api";

// Manage the registration mutation.
export function useRegister() {
  return useMutation({
    mutationFn: registerAccount,
    gcTime: 0,
  });
}