import { test, expect } from "@playwright/test";

import {
  addCard,
  columnLocator,
  createBoard,
  dragCardToColumn,
  uniqueName,
} from "./helpers/factories";

/**
 * Guards the nastiest bug the search/filter feature can introduce.
 *
 * `KanbanBoard` renders the *filtered* columns but also computes each drop's
 * fractional sort key in `onDragEnd`. Both must read the same list. If
 * rendering were filtered while the drag math read the unfiltered board, the
 * key would be derived from rows the user cannot see.
 *
 * The target column deliberately contains one visible and one hidden card, so
 * the filtered and unfiltered sibling lists differ in length — that difference
 * is what makes the two code paths diverge. Filtering by search rather than by
 * label keeps this independent of the label UI while hitting the same
 * `viewColumns` path.
 */
test("dragging while filtered moves the card without disturbing hidden cards", async ({
  page,
}) => {
  await createBoard(page, uniqueName("Filtered DnD"));

  // A token shared by the cards that stay visible under the filter.
  const tok = `keep${Date.now().toString(36)}`;
  const mover = `${tok} mover`;
  const visible = `${tok} visible`;
  const hiddenA = uniqueName("zzz hidden A");
  const hiddenB = uniqueName("zzz hidden B");

  await addCard(page, "To Do", mover);
  await addCard(page, "To Do", hiddenA);
  await addCard(page, "In Progress", visible);
  await addCard(page, "In Progress", hiddenB);

  const search = page.getByRole("searchbox", { name: "Search cards" });
  await search.fill(tok);

  // Source shows 1 of 2, target shows 1 of 2 — both lists are now shorter than
  // the real columns, which is the condition that exposes the bug.
  await expect(
    columnLocator(page, "To Do").locator("[data-card-title]"),
  ).toHaveCount(1);
  await expect(
    columnLocator(page, "In Progress").locator("[data-card-title]"),
  ).toHaveCount(1);

  await dragCardToColumn(page, mover, "In Progress");
  await expect(
    columnLocator(page, "In Progress").locator(`[data-card-title="${mover}"]`),
  ).toBeVisible();

  // Clear the filter: the hidden cards must be untouched, in their original
  // columns, and nothing may have been lost.
  await search.fill("");
  await expect(
    columnLocator(page, "To Do").locator(`[data-card-title="${hiddenA}"]`),
  ).toBeVisible();
  await expect(
    columnLocator(page, "In Progress").locator(`[data-card-title="${hiddenB}"]`),
  ).toBeVisible();
  await expect(
    columnLocator(page, "To Do").locator(`[data-card-title="${mover}"]`),
  ).toHaveCount(0);

  // The server agrees with the optimistic view.
  await page.reload();
  await expect(
    columnLocator(page, "To Do").locator("[data-card-title]"),
  ).toHaveCount(1);
  await expect(
    columnLocator(page, "In Progress").locator("[data-card-title]"),
  ).toHaveCount(3);
  await expect(
    columnLocator(page, "In Progress").locator(`[data-card-title="${mover}"]`),
  ).toBeVisible();
});
