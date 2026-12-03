import { api } from "@/lib/api";
import type {
  CurrentUser,
  LoginInput,
  LoginResponse,
  LogoutResponse,
  RegisterInput,
  RegisterResponse,
} from "@/features/auth/auth.types";

// Register an account through the BFF.
export function registerAccount(data: RegisterInput) {
  return api.post<RegisterResponse>("/auth/register", data);
}

// Authenticate the user through the BFF.
export function loginAccount(data: LoginInput) {
  return api.post<LoginResponse>("/auth/login", data);
}

// Terminate the current browser session.
export function logoutAccount() {
  return api.post<LogoutResponse>("/auth/logout", {});
}

// Retrieve the currently authenticated user.
export function getCurrentUser(signal?: AbortSignal) {
  return api.get<CurrentUser>("/auth/me", signal);
}