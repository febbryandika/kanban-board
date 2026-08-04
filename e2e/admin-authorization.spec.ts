import { test, expect } from "@playwright/test";

/**
 * Authorization boundary for the admin surface. Runs under the default
 * `chromium` project, whose storageState is an ordinary (non-admin) account.
 */

test("a non-admin is redirected away from /admin", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/boards$/);
});

test("a non-admin does not see the People nav entry", async ({ page }) => {
  await page.goto("/boards");
  await expect(page.getByRole("heading", { name: "Boards" })).toBeVisible();
  await expect(page.getByRole("link", { name: /People/ })).toHaveCount(0);
});

test("a non-admin cannot create users through the admin API", async ({
  page,
  request,
}) => {
  // Hitting the plugin endpoint directly, with the non-admin's cookies — the UI
  // never renders this control, but the endpoint is reachable regardless.
  await page.goto("/boards");
  const res = await request.post("/api/auth/admin/create-user", {
    data: {
      name: "Smuggled In",
      email: `smuggled-${Date.now()}@example.com`,
      password: "smuggled1234",
      role: "admin",
    },
  });
  expect(res.status()).toBeGreaterThanOrEqual(400);
  expect(res.status()).toBeLessThan(500);
});
