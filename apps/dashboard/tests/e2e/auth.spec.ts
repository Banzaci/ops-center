import { test, expect } from "@playwright/test";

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