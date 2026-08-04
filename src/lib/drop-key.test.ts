import { describe, expect, it } from "vitest";

import { crossColumnDropKey, sameColumnDropKey } from "@/lib/drop-key";
import type { BoardCardItem } from "@/types/board";

function card(id: string, sortOrder: string): BoardCardItem {
  return {
    id,
    columnId: "col",
    title: id,
    description: null,
    dueDate: null,
    sortOrder,
    assigneeId: null,
    labels: [],
    commentCount: 0,
  };
}

/** Ordering invariant: a key must sort strictly between its neighbours. */
function between(key: string, prev: string | null, next: string | null) {
  if (prev !== null) expect(key > prev).toBe(true);
  if (next !== null) expect(key < next).toBe(true);
}

describe("crossColumnDropKey", () => {
  const real = [card("a", "a0"), card("b", "a1"), card("c", "a2")];

  it("appends after the last card when dropped on the column", () => {
    const key = crossColumnDropKey({
      visibleTargetCards: real,
      realTargetCards: real,
      cardId: "moved",
      overCardId: null,
    })!;
    between(key, "a2", null);
  });

  it("inserts before the hovered card", () => {
    const key = crossColumnDropKey({
      visibleTargetCards: real,
      realTargetCards: real,
      cardId: "moved",
      overCardId: "b",
    })!;
    between(key, "a0", "a1");
  });

  it("inserts at the head when the first card is hovered", () => {
    const key = crossColumnDropKey({
      visibleTargetCards: real,
      realTargetCards: real,
      cardId: "moved",
      overCardId: "a",
    })!;
    between(key, null, "a0");
  });

  // The filter cases: `visible` is a subset of `real`.
  it("never collides with a hidden card when appending after the last visible one", () => {
    // Visible: [a]. Hidden: b, c. Naively appending after `a` with next=null
    // yields a key >= "a1", which is exactly what `b` already owns.
    const visible = [real[0]];
    const key = crossColumnDropKey({
      visibleTargetCards: visible,
      realTargetCards: real,
      cardId: "moved",
      overCardId: null,
    })!;
    expect(key).not.toBe("a1");
    expect(key).not.toBe("a2");
    // It lands after the card the user saw and before the first hidden one.
    between(key, "a0", "a1");
  });

  it("inserts before a hovered card even when hidden cards precede it", () => {
    // Visible: [c]. Hidden: a, b. Dropping on `c` must land before `c` and
    // after `b` — the real predecessor — not before `a`.
    const visible = [real[2]];
    const key = crossColumnDropKey({
      visibleTargetCards: visible,
      realTargetCards: real,
      cardId: "moved",
      overCardId: "c",
    })!;
    between(key, null, "a2");
  });

  it("keeps keys distinct across repeated drops into a filtered column", () => {
    const visible = [real[0]];
    const keys = new Set<string>();
    let current = [...real];
    for (let i = 0; i < 5; i++) {
      const key = crossColumnDropKey({
        visibleTargetCards: visible,
        realTargetCards: current,
        cardId: `moved-${i}`,
        overCardId: null,
      })!;
      expect(keys.has(key)).toBe(false);
      expect(current.some((c) => c.sortOrder === key)).toBe(false);
      keys.add(key);
      current = [...current, card(`moved-${i}`, key)].sort((x, y) =>
        x.sortOrder < y.sortOrder ? -1 : 1,
      );
    }
  });
});

describe("sameColumnDropKey", () => {
  const real = [card("a", "a0"), card("b", "a1"), card("c", "a2")];

  it("returns null when the card is dropped on itself", () => {
    expect(
      sameColumnDropKey({
        visibleCards: real,
        realCards: real,
        cardId: "b",
        overCardId: "b",
      }),
    ).toBeNull();
  });

  it("returns null when the card is not in the column", () => {
    expect(
      sameColumnDropKey({
        visibleCards: real,
        realCards: real,
        cardId: "nope",
        overCardId: "a",
      }),
    ).toBeNull();
  });

  it("moves a card upward to before its target", () => {
    const key = sameColumnDropKey({
      visibleCards: real,
      realCards: real,
      cardId: "c",
      overCardId: "a",
    })!;
    between(key, null, "a0");
  });

  it("moves a card downward to after its target", () => {
    const key = sameColumnDropKey({
      visibleCards: real,
      realCards: real,
      cardId: "a",
      overCardId: "c",
    })!;
    between(key, "a2", null);
  });

  it("reorders within the visible subset without colliding with hidden cards", () => {
    // Visible: [a, c]. Hidden: b (between them). Moving `a` after `c` must not
    // produce a key equal to any real key.
    const visible = [real[0], real[2]];
    const key = sameColumnDropKey({
      visibleCards: visible,
      realCards: real,
      cardId: "a",
      overCardId: "c",
    })!;
    expect(real.some((c) => c.sortOrder === key)).toBe(false);
    between(key, "a2", null);
  });
});
