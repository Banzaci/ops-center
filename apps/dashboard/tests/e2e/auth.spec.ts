import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import {
  manageTestAccount,
  registerAndLogin,
} from "./helpers/auth";

// Verify that anonymous users cannot access the dashboard.
test("should redirect to login", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/login$/);
});

// Verify that the login page renders.
test("should display the login form", async ({ page }) => {
  await page.goto("/login");

  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
});

// Verify registration validation.
test("should reject invalid registration data", async ({ page }) => {
  await page.goto("/register");

  await page.getByLabel("Email").fill("invalid");
  await page.getByLabel("Password").fill("short");

  await page.getByRole("button", {
    name: "Create account",
  }).click();

  await expect(page.getByLabel("Email"))
    .toHaveAttribute("aria-invalid", "true");
});

// Verify the complete authentication lifecycle.
test("should register, authenticate and logout", async ({ page }) => {
  test.setTimeout(60_000);

  const email = `e2e-${randomUUID()}@example.com`;

  try {
    await registerAndLogin(page, email);

    const cookies = await page.context().cookies();

    const session = cookies.find(
      (cookie) => cookie.name === "access_token",
    );

    expect(session?.httpOnly).toBe(true);

    await page.getByRole("button", {
      name: "Sign out",
    }).click();

    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);
  } finally {
    manageTestAccount("delete", email);
  }
});