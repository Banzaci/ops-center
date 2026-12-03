import { expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

// Manage temporary accounts in the isolated test database.
export function manageTestAccount(
  action: "verify" | "delete",
  email: string,
) {
  execFileSync(
    process.execPath,
    ["scripts/auth-e2e-fixture.mjs", action, email],
    {
      cwd: resolve(process.cwd(), "../api"),
      stdio: "inherit",
      timeout: 10_000,
    },
  );
}

// Register and authenticate a temporary account.
export async function registerAndLogin(
  page: Page,
  email: string,
  password = "ExamplePassword123!",
) {
  await page.goto("/register");

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);

  await page.getByRole("button", {
    name: "Create account",
  }).click();

  await expect(
    page.getByText(/Account created/),
  ).toBeVisible();

  manageTestAccount("verify", email);

  await page.goto("/login");

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);

  await page.getByRole("button", {
    name: "Sign in",
  }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
}