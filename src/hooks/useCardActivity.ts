"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchJson } from "@/lib/api";
import type { CardActivityEntry } from "@/types/board";

/** A card's activity timeline, fetched lazily when the modal opens — same shape
 * as `useComments`, and for the same reason: it's per-card and unbounded, so it
 * stays out of the board payload. */
export function useCardActivity(cardId: string | null) {
  return useQuery({
    queryKey: ["card-activity", cardId],
    queryFn: () =>
      fetchJson<CardActivityEntry[]>(`/api/cards/${cardId}/activity`),
    enabled: Boolean(cardId),
  });
}
