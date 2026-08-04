"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { fetchJson } from "@/lib/api";
import type { ArchivedCard } from "@/types/board";

const ARCHIVE_KEY = ["archive"] as const;

/** Every archived card across the boards the user belongs to. */
export function useArchivedCards() {
  return useQuery({
    queryKey: ARCHIVE_KEY,
    queryFn: () => fetchJson<ArchivedCard[]>("/api/archive"),
  });
}

/**
 * Restore an archived card. Reuses the existing archive endpoint — it already
 * takes `isArchived` in both directions and gates on membership, so no separate
 * unarchive route exists.
 */
export function useRestoreCard() {
  const qc = useQueryClient();
  // The sidebar's Archive / Due dates counts are rendered by the (app) Server
  // Component layout, so a purely client-side mutation would leave them stale.
  const router = useRouter();
  return useMutation({
    mutationFn: (card: ArchivedCard) =>
      fetchJson(`/api/cards/${card.id}/archive`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ isArchived: false }),
      }),
    onMutate: async (card) => {
      await qc.cancelQueries({ queryKey: ARCHIVE_KEY });
      const prev = qc.getQueryData<ArchivedCard[]>(ARCHIVE_KEY);
      if (prev) {
        qc.setQueryData<ArchivedCard[]>(
          ARCHIVE_KEY,
          prev.filter((c) => c.id !== card.id),
        );
      }
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(ARCHIVE_KEY, ctx.prev);
    },
    onSettled: (_d, _e, card) => {
      qc.invalidateQueries({ queryKey: ARCHIVE_KEY });
      // The card reappears on its board, so that board's cache is now stale.
      qc.invalidateQueries({ queryKey: ["board", card.boardId] });
      router.refresh();
    },
  });
}
