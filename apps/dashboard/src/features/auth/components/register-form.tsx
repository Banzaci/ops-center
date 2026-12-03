"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { registerSchema } from "@/features/auth/auth.schemas";
import { useRegister } from "@/features/auth/hooks/use-register";
import { TextField } from "@/components/custom/text-field";

type FieldErrors = {
  email?: string[];
  password?: string[];
};

// Render and validate the registration form.
export function RegisterForm() {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [registered, setRegistered] = useState(false);
  const register = useRegister();

  // Validate credentials before submitting the mutation.
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    const result = registerSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });

    setErrors({});

    if (!result.success) {
      setErrors(z.flattenError(result.error).fieldErrors);
      return;
    }

    try {
      await register.mutateAsync(result.data);
      form.reset();
      register.reset();
      setRegistered(true);
    } catch {
      // React Query exposes the request error.
    }
  }

  if (registered) {
    return (
      <div className="rounded-lg border border-success/20 bg-success/10 p-4">
        <p role="status" className="text-sm text-success">
          Account created. Email verification is required.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4"
    >
      <TextField
        id="email"
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.[0]}
        required
      />

      <TextField
        id="password"
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        error={errors.password?.[0]}
        required
      />

      {register.isError && (
        <p role="alert" className="text-sm text-destructive">
          {register.error.message}
        </p>
      )}

      <Button
        type="submit"
        disabled={register.isPending}
        className="w-full"
      >
        {register.isPending
          ? "Creating account..."
          : "Create account"}
      </Button>
    </form>
  );
}