import { arrayMove } from "@dnd-kit/sortable";

import { keyBetween } from "@/lib/fractional";
import type { BoardCardItem } from "@/types/board";

/**
 * Where a dropped card's new `sortOrder` comes from.
 *
 * Search/filter makes this subtle. The user drops relative to the cards they can
 * *see*, but the column may also hold cards the filter is hiding, and those have
 * real sort keys sitting in the same range.
 *
 * Computing the key purely from the visible list is wrong in a quiet way: append
 * after the last visible card resolves to `keyBetween(lastVisible, null)`, which
 * can produce exactly the key a hidden card already owns — two cards with an
 * identical `sortOrder` and therefore an arbitrary order.
 *
 * Computing it purely from the real list is wrong in a loud way: the key comes
 * from neighbours the user cannot see, so the card visibly lands somewhere they
 * didn't drop it.
 *
 * So: the *anchor* comes from the visible list (what the user saw), and the
 * *keys* come from the real list (what actually has to stay ordered). The card
 * lands immediately after its visible predecessor and before whatever really
 * follows it — hidden or not. With no filter active the two lists are identical
 * and this reduces to the plain neighbour lookup.
 */

/** `null` means the drop is a no-op and no mutation should be sent. */
export type DropKeyResult = string | null;

function keyFromAnchor(
  realCards: BoardCardItem[],
  cardId: string,
  prevVisibleId: string | null,
): string {
  // The dragged card must not be its own neighbour.
  const real = realCards.filter((c) => c.id !== cardId);
  const prevIdx = prevVisibleId
    ? real.findIndex((c) => c.id === prevVisibleId)
    : -1;
  const prevKey = prevIdx >= 0 ? real[prevIdx].sortOrder : null;
  const nextKey = real[prevIdx + 1]?.sortOrder ?? null;
  return keyBetween(prevKey, nextKey);
}

/**
 * Key for a card moved into a different column.
 *
 * @param overCardId the visible card being hovered, or `null` when the drop
 *   landed on the column itself (append after the last visible card).
 */
export function crossColumnDropKey({
  visibleTargetCards,
  realTargetCards,
  cardId,
  overCardId,
}: {
  visibleTargetCards: BoardCardItem[];
  realTargetCards: BoardCardItem[];
  cardId: string;
  overCardId: string | null;
}): DropKeyResult {
  // Dropping on a card inserts before it; dropping on the column appends.
  const overIdx = overCardId
    ? visibleTargetCards.findIndex((c) => c.id === overCardId)
    : -1;
  const insertIdx = overIdx >= 0 ? overIdx : visibleTargetCards.length;
  const prevVisible = visibleTargetCards[insertIdx - 1] ?? null;
  return keyFromAnchor(realTargetCards, cardId, prevVisible?.id ?? null);
}

/** Key for a card reordered within its own column. */
export function sameColumnDropKey({
  visibleCards,
  realCards,
  cardId,
  overCardId,
}: {
  visibleCards: BoardCardItem[];
  realCards: BoardCardItem[];
  cardId: string;
  overCardId: string | null;
}): DropKeyResult {
  const oldIndex = visibleCards.findIndex((c) => c.id === cardId);
  if (oldIndex === -1) return null;

  const newIndex = overCardId
    ? visibleCards.findIndex((c) => c.id === overCardId)
    : visibleCards.length - 1;
  if (newIndex === -1 || newIndex === oldIndex) return null; // no-op

  const reordered = arrayMove(visibleCards, oldIndex, newIndex);
  const pos = reordered.findIndex((c) => c.id === cardId);
  const prevVisible = reordered[pos - 1] ?? null;
  return keyFromAnchor(realCards, cardId, prevVisible?.id ?? null);
}
