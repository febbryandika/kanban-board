"use client";

import { useCallback, useMemo, useState } from "react";

import type { BoardColumnWithCards, BoardDetail } from "@/types/board";

/**
 * Board-scoped search + label/assignee filtering, entirely client-side over the
 * already-loaded `['board', boardId]` query.
 *
 * State is local rather than in the Zustand UI store (which is global and
 * board-agnostic, so filters would leak across boards and need a reset effect)
 * and rather than in the URL (every keystroke would push history or need a
 * debounced replace, and `useSearchParams` drags in a Suspense boundary).
 * Unmounting on navigation is the correct semantic here.
 *
 * IMPORTANT: `viewColumns` is the single source of truth for what the user can
 * see. `KanbanBoard` must use it for rendering, for `SortableContext` items,
 * AND for the `onDragEnd` sort-key math — if rendering were filtered while the
 * drag math read the unfiltered columns, a drop between two visible cards would
 * land somewhere the user didn't target.
 */
export function useBoardFilters(board: BoardDetail | undefined) {
  const [query, setQuery] = useState("");
  const [labelIds, setLabelIds] = useState<string[]>([]);
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);

  const toggleLabel = useCallback((id: string) => {
    setLabelIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }, []);

  const toggleAssignee = useCallback((id: string) => {
    setAssigneeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }, []);

  const clearAll = useCallback(() => {
    setQuery("");
    setLabelIds([]);
    setAssigneeIds([]);
  }, []);

  const activeCount = labelIds.length + assigneeIds.length;
  const isFiltering = activeCount > 0 || query.trim() !== "";

  const { viewColumns, hiddenByColumn } = useMemo(() => {
    const columns = board?.columns ?? [];
    if (!isFiltering) {
      return {
        viewColumns: columns,
        hiddenByColumn: new Map<string, number>(),
      };
    }

    const q = query.trim().toLowerCase();
    const hidden = new Map<string, number>();
    const filtered: BoardColumnWithCards[] = columns.map((col) => {
      const cards = col.cards.filter((card) => {
        if (
          q &&
          !card.title.toLowerCase().includes(q) &&
          !(card.description ?? "").toLowerCase().includes(q)
        ) {
          return false;
        }
        if (
          labelIds.length &&
          !card.labels.some((l) => labelIds.includes(l.id))
        ) {
          return false;
        }
        if (
          assigneeIds.length &&
          !(card.assigneeId && assigneeIds.includes(card.assigneeId))
        ) {
          return false;
        }
        return true;
      });
      hidden.set(col.id, col.cards.length - cards.length);
      return { ...col, cards };
    });

    return { viewColumns: filtered, hiddenByColumn: hidden };
  }, [board?.columns, isFiltering, query, labelIds, assigneeIds]);

  return {
    query,
    setQuery,
    labelIds,
    toggleLabel,
    assigneeIds,
    toggleAssignee,
    clearAll,
    activeCount,
    isFiltering,
    viewColumns,
    hiddenByColumn,
  };
}

export type BoardFilters = ReturnType<typeof useBoardFilters>;
