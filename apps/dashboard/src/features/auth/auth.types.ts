import type { z } from "zod";
import type { currentUserSchema, loginSchema, registerSchema } from "@/features/auth/auth.schemas";

export type RegisterInput = z.infer<typeof registerSchema>;

export type RegisterResponse = {
  id: string;
  email: string;
  role: "OWNER";
  emailVerified: boolean;
  createdAt: string;
};

export type LoginInput = z.infer<typeof loginSchema>;

export type LoginResponse = {
  authenticated: true;
};

export type LogoutResponse = {
  authenticated: false;
};

export type CurrentUser = z.infer<typeof currentUserSchema>;