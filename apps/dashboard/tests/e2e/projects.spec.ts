import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import {
  manageTestAccount,
  registerAndLogin,
} from "./helpers/auth";

// Verify project creation, modification and deletion.
test("should manage the complete project lifecycle", async ({ page }) => {
  test.setTimeout(60_000);

  const email = `e2e-${randomUUID()}@example.com`;
  const name = `Project-${randomUUID()}`;
  const updatedName = `${name}-updated`;

  try {
    await registerAndLogin(page, email);

    await page.getByRole("link", {
      name: "Projects",
      exact: true,
    }).click();

    await expect(page).toHaveURL(/\/projects$/);

    await expect(
      page.getByText("No projects yet"),
    ).toBeVisible();

    // Create a project.
    await page.getByLabel("Project name").fill(name);

    await page.getByRole("button", {
      name: "Create project",
      exact: true,
    }).click();

    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();

    // Verify persistence after reloading.
    await page.reload();

    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();

    // Edit the project.
    await page.getByRole("button", {
      name: "Edit",
      exact: true,
    }).click();

    const editForm = page.locator("form").filter({
      has: page.getByRole("button", {
        name: "Save",
        exact: true,
      }),
    });

    await editForm.getByLabel("Project name").fill(updatedName);

    await editForm.getByRole("button", {
      name: "Save",
      exact: true,
    }).click();

    await expect(
      page.getByRole("heading", {
        name: updatedName,
        exact: true,
      }),
    ).toBeVisible();

    await page.reload();

    await expect(
      page.getByRole("heading", {
        name: updatedName,
        exact: true,
      }),
    ).toBeVisible();

    // Delete the project.
    await page.getByRole("button", {
      name: "Delete",
      exact: true,
    }).click();

    await expect(
      page.getByText(`Delete ${updatedName}?`),
    ).toBeVisible();

    await page.getByRole("button", {
      name: "Delete",
      exact: true,
    }).click();

    await expect(
      page.getByText("No projects yet"),
    ).toBeVisible();

    await page.reload();

    await expect(
      page.getByText("No projects yet"),
    ).toBeVisible();
  } finally {
    manageTestAccount("delete", email);
  }
});