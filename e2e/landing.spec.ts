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

    test("its calls to action lead to sign-in, not sign-up", async ({ page }) => {
      await page.goto("/");
      // Registration is closed, so nothing on the page may offer to create an
      // account — that would send visitors into a flow that rejects them.
      await expect(page.getByText(/sign up/i)).toHaveCount(0);
      await expect(page.getByText(/start free|free trial/i)).toHaveCount(0);

      // A Button rendered as a Link exposes role "button", not "link" — the
      // same convention factories.ts relies on for "New board".
      await page.getByRole("button", { name: "Open the board" }).click();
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
