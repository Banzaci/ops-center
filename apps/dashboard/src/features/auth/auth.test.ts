import { afterEach, describe, expect, it, vi } from "vitest";
import { registerSchema } from "@/features/auth/auth.schemas";
import { registerAccount } from "@/features/auth/auth.api";
import { loginSchema } from "@/features/auth/auth.schemas";
import {
  loginAccount,
  logoutAccount,
} from "@/features/auth/auth.api";
import { api } from "@/lib/api";

describe("Registration", () => {
  const credentials = {
    email: "test@example.com",
    password: "ExamplePassword123!",
  };

  // Restore mocked functions after each test.
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Verify valid registration data.
  it("should accept valid credentials", () => {
    expect(registerSchema.safeParse(credentials).success)
      .toBe(true);
  });

  // Reject invalid email addresses.
  it("should reject invalid emails", () => {
    expect(registerSchema.safeParse({
      ...credentials,
      email: "invalid",
    }).success).toBe(false);
  });

  // Enforce the password policy.
  it("should reject short passwords", () => {
    expect(registerSchema.safeParse({
      ...credentials,
      password: "short",
    }).success).toBe(false);
  });

  // Prevent client-controlled role assignment.
  it("should reject additional roles", () => {
    expect(registerSchema.safeParse({
      ...credentials,
      role: "ADMIN",
    }).success).toBe(false);
  });

  // Verify the registration endpoint and payload.
  it("should call the registration API", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({
      id: "test-id",
      role: "OWNER",
    });

    await registerAccount(credentials);

    expect(post).toHaveBeenCalledWith(
      "/auth/register",
      credentials,
    );
  });
});

describe("Authentication", () => {
  const credentials = {
    email: "test@example.com",
    password: "ExamplePassword123!",
  };

  // Restore mocked dependencies.
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Validate login credentials.
  it("should accept valid credentials", () => {
    expect(loginSchema.safeParse(credentials).success).toBe(true);
  });

  // Reject empty passwords.
  it("should reject empty passwords", () => {
    expect(loginSchema.safeParse({
      ...credentials,
      password: "",
    }).success).toBe(false);
  });

  // Verify login API communication.
  it("should call the login API", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({
      authenticated: true,
    });

    await loginAccount(credentials);

    expect(post).toHaveBeenCalledWith("/auth/login", credentials);
  });

  // Verify logout API communication.
  it("should call the logout API", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({
      authenticated: false,
    });

    await logoutAccount();

    expect(post).toHaveBeenCalledWith("/auth/logout", {});
  });
});