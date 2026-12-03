"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/custom/text-field";
import { loginSchema } from "@/features/auth/auth.schemas";
import { useLogin } from "@/features/auth/hooks/use-login";
import { useLogout } from "@/features/auth/hooks/use-logout";

type FieldErrors = {
  email?: string[];
  password?: string[];
};

// Render the login form and handle authentication.
export function LoginForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [authenticated, setAuthenticated] = useState(false);
  const login = useLogin();
  const logout = useLogout();

  // Validate and submit login credentials.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    const result = loginSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });

    setErrors({});
    login.reset();

    if (!result.success) {
      setErrors(z.flattenError(result.error).fieldErrors);
      return;
    }

    try {
      await login.mutateAsync(result.data);
      form.reset();
      login.reset();
      router.replace("/dashboard");
    } catch {
      // React Query exposes the authentication error.
    }
  }

  // End the current session.
  async function handleLogout() {
    try {
      await logout.mutateAsync();
      logout.reset();
      setAuthenticated(false);
    } catch {
      // React Query exposes the logout error.
    }
  }

  if (authenticated) {
    return (
      <div className="space-y-4">
        <p role="status">Successfully authenticated.</p>

        {logout.isError && (
          <p role="alert" className="text-destructive">
            {logout.error.message}
          </p>
        )}

        <Button
          onClick={handleLogout}
          disabled={logout.isPending}
          className="w-full"
        >
          Sign out
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <TextField
        id="email"
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.[0]}
        defaultValue="test@test.com"
        required
      />

      <TextField
        id="password"
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        error={errors.password?.[0]}
        defaultValue="Test1234"
        required
      />

      {login.isError && (
        <p role="alert" className="text-sm text-destructive">
          {login.error.message}
        </p>
      )}

      <Button
        type="submit"
        disabled={login.isPending}
        className="w-full"
      >
        {login.isPending ? "Signing in..." : "Sign in"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-medium text-primary hover:underline"
        >
          Register
        </Link>
      </p>
    </form>
  );
}