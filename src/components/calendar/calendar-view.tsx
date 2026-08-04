"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { useCalendar } from "@/hooks/useCalendar";
import { cn } from "@/lib/utils";
import { DUE_TONE_CLASS, dueInfo } from "@/lib/due-date";
import type { CalendarCard } from "@/types/board";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Sunday of the week containing the 1st, so the grid starts on a week boundary. */
function gridStart(month: Date): Date {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first);
  start.setDate(1 - first.getDay());
  start.setHours(0, 0, 0, 0);
  return start;
}

/** Six weeks always — a fixed height stops the grid jumping between months. */
const CELL_COUNT = 42;

export function CalendarView() {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const start = useMemo(() => gridStart(month), [month]);
  const end = useMemo(() => {
    const e = new Date(start);
    e.setDate(start.getDate() + CELL_COUNT - 1);
    e.setHours(23, 59, 59, 999);
    return e;
  }, [start]);

  const { data, isPending, isError } = useCalendar(start, end);

  // Bucket by local calendar day; the API returns UTC ISO strings.
  const byDay = useMemo(() => {
    const map = new Map<string, CalendarCard[]>();
    for (const card of data ?? []) {
      const key = new Date(card.dueDate).toDateString();
      const list = map.get(key) ?? [];
      list.push(card);
      map.set(key, list);
    }
    return map;
  }, [data]);

  const today = new Date().toDateString();
  const monthLabel = month.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  function shiftMonth(delta: number) {
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));
  }

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-3.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="text-[18px] font-semibold tracking-[-0.02em]">
          {monthLabel}
        </h2>
        <span className="text-[12px] text-muted-foreground">
          {isPending
            ? "Loading…"
            : isError
              ? "Couldn't load due dates."
              : `${data?.length ?? 0} ${data?.length === 1 ? "card has" : "cards have"} a due date in view`}
        </span>
        <div className="flex-1" />
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="flex size-7 items-center justify-center rounded-md border border-border-strong bg-card text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronLeft className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              setMonth(() => {
                const d = new Date();
                return new Date(d.getFullYear(), d.getMonth(), 1);
              })
            }
            className="h-7 rounded-md border border-border-strong bg-card px-2.5 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="flex size-7 items-center justify-center rounded-md border border-border-strong bg-card text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronRight className="size-3.5" />
          </button>
        </div>
      </div>

      {/* 1px gaps over a border-coloured background give hairline grid lines. */}
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border bg-border">
        {WEEKDAYS.map((d) => (
          <div
            key={d}
            className="bg-secondary px-2.5 py-2 text-[11px] font-semibold tracking-[0.05em] text-text-3 uppercase"
          >
            {d}
          </div>
        ))}

        {Array.from({ length: CELL_COUNT }, (_, i) => {
          const date = new Date(start);
          date.setDate(start.getDate() + i);
          const key = date.toDateString();
          const inMonth = date.getMonth() === month.getMonth();
          const isToday = key === today;
          const cards = byDay.get(key) ?? [];

          return (
            <div
              key={key}
              className={cn(
                "flex min-h-24 flex-col gap-1.5 p-2",
                isToday
                  ? "bg-brand-soft"
                  : inMonth
                    ? "bg-card"
                    : "bg-secondary",
              )}
            >
              <span
                className={cn(
                  "font-mono text-[11.5px]",
                  isToday
                    ? "font-bold text-brand"
                    : inMonth
                      ? "font-medium text-muted-foreground"
                      : "text-text-3",
                )}
              >
                {date.getDate()}
              </span>

              {isPending && inMonth && i % 5 === 0 && (
                <Skeleton className="h-5 rounded-sm" />
              )}

              {cards.map((card) => {
                const tone = dueInfo(card.dueDate).tone;
                return (
                  <Link
                    key={card.id}
                    // Deep-links into the board's card modal via ?card=.
                    href={`/board/${card.boardId}?card=${card.id}`}
                    title={`${card.title} — ${card.boardName} · ${card.columnName}`}
                    className={cn(
                      "truncate rounded-sm px-1.5 py-1 text-[11px] leading-tight font-medium transition-[filter]",
                      DUE_TONE_CLASS[tone],
                      "hover:brightness-95",
                    )}
                  >
                    {card.title}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
