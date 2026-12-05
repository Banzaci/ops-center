import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import {
  manageTestAccount,
  registerAndLogin,
} from "./helpers/auth";

// Verify service registration and monitoring configuration.
test("should manage service monitoring", async ({ page }) => {
  test.setTimeout(60_000);

  const email = `e2e-${randomUUID()}@example.com`;
  const projectName = `Project-${randomUUID()}`;
  const serviceName = "Backend API";
  const healthCheckUrl = "https://api.example.com/health";

  try {
    await registerAndLogin(page, email);

    await page.getByRole("link", {
      name: "Projects",
      exact: true,
    }).click();

    // Create and open a project.
    await page.getByLabel("Project name").fill(projectName);

    await page.getByRole("button", {
      name: "Create project",
      exact: true,
    }).click();

    await page.getByRole("link", {
      name: projectName,
      exact: true,
    }).click();

    await expect(page).toHaveURL(/\/projects\/[^/]+$/);

    await expect(
      page.getByText("No services yet"),
    ).toBeVisible();

    // Register a service.
    await page.getByLabel("Service name").fill(serviceName);

    await page.getByRole("button", {
      name: "Register service",
      exact: true,
    }).click();

    await expect(
      page.getByRole("heading", {
        name: serviceName,
        exact: true,
      }),
    ).toBeVisible();

    await expect(
      page.getByText("Disabled", { exact: true }),
    ).toBeVisible();

    // Configure HTTP monitoring.
    await page.getByRole("button", {
      name: "Configure monitoring",
    }).click();

    await page.getByLabel("Health check URL").fill(healthCheckUrl);
    await page.getByLabel("Interval (seconds)").fill("30");
    await page.getByLabel("Timeout (milliseconds)").fill("3000");
    await page.getByLabel("Expected HTTP status code").fill("204");
    await page.getByLabel("Enable monitoring").check();

    await page.getByRole("button", {
      name: "Save",
      exact: true,
    }).click();

    await expect(
      page.getByText("Enabled", { exact: true }),
    ).toBeVisible();

    // Verify persisted configuration.
    await page.reload();

    await expect(
      page.getByText("Enabled", { exact: true }),
    ).toBeVisible();

    await page.getByRole("button", {
      name: "Configure monitoring",
    }).click();

    await expect(
      page.getByLabel("Health check URL"),
    ).toHaveValue(healthCheckUrl);

    await expect(
      page.getByLabel("Interval (seconds)"),
    ).toHaveValue("30");

    await expect(
      page.getByLabel("Timeout (milliseconds)"),
    ).toHaveValue("3000");

    await expect(
      page.getByLabel("Expected HTTP status code"),
    ).toHaveValue("204");

    await expect(
      page.getByLabel("Enable monitoring"),
    ).toBeChecked();

    // Disable monitoring.
    await page.getByLabel("Enable monitoring").uncheck();

    await page.getByRole("button", {
      name: "Save",
      exact: true,
    }).click();

    await expect(
      page.getByText("Disabled", { exact: true }),
    ).toBeVisible();

    await page.reload();

    await expect(
      page.getByText("Disabled", { exact: true }),
    ).toBeVisible();

  } finally {
    manageTestAccount("delete", email);
  }
});