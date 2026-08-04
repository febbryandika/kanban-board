import { test, expect } from "@playwright/test";

import { signIn, uniqueUser } from "./helpers/factories";

/**
 * Admin user management. Runs under the `admin` Playwright project, whose
 * storageState belongs to an account promoted in auth.setup.ts.
 */

test("an admin can create an account that the new person can sign in with", async ({
  page,
}) => {
  const invitee = uniqueUser();

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Manage access" })).toBeVisible();

  await page.getByLabel("Name").fill(invitee.name);
  await page.getByLabel("Email").fill(invitee.email);
  await page.getByLabel("Temporary password").fill(invitee.password);
  await page.getByRole("button", { name: "Create account" }).click();

  // The new account shows up in the list.
  await expect(page.getByText(invitee.email)).toBeVisible();

  // And it actually works — the real proof that admin-created accounts are
  // usable while public sign-up is closed.
  await page.context().clearCookies();
  await signIn(page, invitee);
  await expect(page).toHaveURL(/\/boards$/);
});

test("the admin sees the People nav entry", async ({ page }) => {
  await page.goto("/boards");
  await expect(page.getByRole("link", { name: /People/ })).toBeVisible();
});

test("creating a duplicate email is rejected", async ({ page }) => {
  const invitee = uniqueUser();

  await page.goto("/admin");
  await page.getByLabel("Name").fill(invitee.name);
  await page.getByLabel("Email").fill(invitee.email);
  await page.getByLabel("Temporary password").fill(invitee.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText(invitee.email)).toBeVisible();

  await page.getByLabel("Name").fill(invitee.name);
  await page.getByLabel("Email").fill(invitee.email);
  await page.getByLabel("Temporary password").fill(invitee.password);
  await page.getByRole("button", { name: "Create account" }).click();

  // Scoped to the form: Next renders its own role="alert" route announcer, so
  // an unscoped getByRole("alert") matches two elements.
  await expect(
    page.locator("form").getByRole("alert"),
  ).toContainText(/already uses that email/i);
});
