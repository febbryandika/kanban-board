import { test, expect } from "@playwright/test";

import { columnLocator, dragCardToColumn } from "./helpers/factories";

/**
 * The public demo. Runs entirely logged out: the board talks to an in-memory
 * backend installed client-side, so none of this touches the database.
 */
test.describe("demo", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("an anonymous visitor gets a working board", async ({ page }) => {
    await page.goto("/demo");

    await expect(page.getByText(/nothing is saved/i)).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Product Roadmap" }),
    ).toBeVisible();
    await expect(page.locator('[data-testid="board-column"]')).toHaveCount(3);
    await expect(page.locator('[data-testid="card"]')).toHaveCount(7);
  });

  test("cards can be dragged between columns", async ({ page }) => {
    await page.goto("/demo");
    await expect(page.locator('[data-testid="card"]')).toHaveCount(7);

    await dragCardToColumn(page, "Set up product analytics", "Done", {
      awaitNetwork: false,
    });

    await expect(
      columnLocator(page, "Done").locator(
        '[data-card-title="Set up product analytics"]',
      ),
    ).toBeVisible();
    await expect(
      columnLocator(page, "To Do").locator(
        '[data-card-title="Set up product analytics"]',
      ),
    ).toHaveCount(0);
  });

  test("a card can be added and the demo reset back to its seed", async ({
    page,
  }) => {
    await page.goto("/demo");
    const column = columnLocator(page, "To Do");

    await column.getByRole("button", { name: "Add a card" }).click();
    await column.getByTestId("card-title-input").fill("Something I tried");
    await column.getByRole("button", { name: "Add card" }).click();
    await expect(
      column.locator('[data-card-title="Something I tried"]'),
    ).toBeVisible();

    await page.getByRole("button", { name: "Reset demo" }).click();
    await expect(
      page.locator('[data-card-title="Something I tried"]'),
    ).toHaveCount(0);
    await expect(page.locator('[data-testid="card"]')).toHaveCount(7);
  });

  test("controls backed by server actions are hidden, not broken", async ({
    page,
  }) => {
    await page.goto("/demo");

    // Inviting members goes through a Server Action the demo can't serve.
    await expect(
      page.getByRole("button", { name: "Invite people" }),
    ).toHaveCount(0);

    // Same for label CRUD — but toggling an existing label still works, so the
    // popover itself must still be there.
    await page.locator('[data-card-title="Set up product analytics"]').click();
    const modal = page.getByRole("dialog");
    await expect(modal).toBeVisible();

    await modal.getByRole("button", { name: "Edit labels" }).click();
    await expect(page.getByRole("button", { name: "Create a label" })).toHaveCount(0);
    // Per-label controls are named "Edit <label>" / "Delete <label>"; assert on
    // a seeded label so this can't accidentally match the trigger itself.
    await expect(page.getByRole("button", { name: "Edit Infra" })).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Delete Infra" }),
    ).toHaveCount(0);
  });

  test("the demo never calls the real API", async ({ page }) => {
    const realApiCalls: string[] = [];
    page.on("request", (req) => {
      const url = new URL(req.url());
      // Auth requests are Next's own; anything under /api/ that reaches the
      // network means the interceptor missed a route and a logged-out visitor
      // would have got a 401.
      if (url.pathname.startsWith("/api/") && !url.pathname.startsWith("/api/auth")) {
        realApiCalls.push(`${req.method()} ${url.pathname}`);
      }
    });

    await page.goto("/demo");
    await expect(page.locator('[data-testid="card"]')).toHaveCount(7);
    await dragCardToColumn(page, "Set up product analytics", "Done", {
      awaitNetwork: false,
    });
    await page.waitForTimeout(500);

    expect(realApiCalls).toEqual([]);
  });
});
