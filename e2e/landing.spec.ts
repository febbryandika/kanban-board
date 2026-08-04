import { test, expect } from "@playwright/test";

test.describe("landing page", () => {
  test.describe("logged out", () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test("an anonymous visitor sees the landing page at /", async ({ page }) => {
      await page.goto("/");
      await expect(page).toHaveURL(/\/$/);
      await expect(
        page.getByRole("heading", {
          name: /A board that keeps your side project honest/i,
        }),
      ).toBeVisible();
    });

    test("offers no way to sign up, since registration is closed", async ({
      page,
    }) => {
      await page.goto("/");
      // Nothing may offer to create an account — that would send visitors into
      // a flow that rejects them.
      await expect(page.getByText(/sign up/i)).toHaveCount(0);
      await expect(page.getByText(/start free|free trial/i)).toHaveCount(0);
    });

    test("the body calls to action lead to the demo", async ({ page }) => {
      await page.goto("/");
      // A Button rendered as a Link exposes role "button", not "link" — the
      // same convention factories.ts relies on for "New board".
      await page.getByRole("button", { name: "Try the demo" }).first().click();
      await expect(page).toHaveURL(/\/demo$/);
    });

    test("the header keeps a direct sign-in for people who have an account", async ({
      page,
    }) => {
      await page.goto("/");
      await page
        .locator("header")
        .getByRole("button", { name: "Sign in" })
        .click();
      await expect(page).toHaveURL(/\/login/);
    });
  });

  test("a signed-in visitor is sent straight to their boards", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/boards$/);
  });
});
