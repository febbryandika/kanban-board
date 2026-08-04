"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchJson } from "@/lib/api";
import type { CalendarCard } from "@/types/board";

/** Dated cards across every board the user belongs to, within `[from, to]`.
 * The range is keyed so paging between months is cached per month. */
export function useCalendar(from: Date, to: Date) {
  const fromIso = from.toISOString();
  const toIso = to.toISOString();
  return useQuery({
    queryKey: ["calendar", fromIso, toIso],
    queryFn: () =>
      fetchJson<CalendarCard[]>(
        `/api/calendar?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(toIso)}`,
      ),
  });
}
