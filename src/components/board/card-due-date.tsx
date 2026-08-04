"use client";

import { useState } from "react";
import { CalendarIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useUpdateCard } from "@/hooks/useUpdateCard";
import { cn } from "@/lib/utils";

function formatDue(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Dates are set to local noon so a timezone shift can't roll them a day. */
function atNoon(offsetDays: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(12, 0, 0, 0);
  return d;
}

const QUICK_PICKS: { label: string; get: () => Date | null }[] = [
  { label: "Today", get: () => atNoon(0) },
  { label: "Tomorrow", get: () => atNoon(1) },
  { label: "Next week", get: () => atNoon(7) },
  { label: "None", get: () => null },
];

/** True when the card's current due date falls on the same calendar day as the
 * quick pick (or both are unset), so the active pill reflects reality. */
function sameDay(dueDate: string | null, value: Date | null): boolean {
  if (value === null) return dueDate === null;
  if (dueDate === null) return false;
  return new Date(dueDate).toDateString() === value.toDateString();
}

export function CardDueDate({
  boardId,
  cardId,
  dueDate,
}: {
  boardId: string;
  cardId: string;
  dueDate: string | null;
}) {
  const [open, setOpen] = useState(false);
  const updateCard = useUpdateCard(boardId);
  const selected = dueDate ? new Date(dueDate) : undefined;

  function onSelect(date: Date | undefined) {
    if (!date) return;
    updateCard.mutate({ cardId, dueDate: date.toISOString() });
    setOpen(false);
  }

  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-[11px] font-semibold tracking-[0.06em] text-text-3 uppercase">
        Due date
      </h3>

      {/* Quick picks for the common cases; the calendar below still handles any
       * specific date. All four route through the same useUpdateCard mutation. */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_PICKS.map((pick) => {
          const value = pick.get();
          const on = sameDay(dueDate, value);
          return (
            <button
              key={pick.label}
              type="button"
              aria-pressed={on}
              onClick={() =>
                updateCard.mutate({
                  cardId,
                  dueDate: value ? value.toISOString() : null,
                })
              }
              className={cn(
                "h-7 rounded-md border px-2.5 text-[12px] font-medium transition-colors",
                on
                  ? "border-brand bg-brand-soft text-brand"
                  : "border-border-strong bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {pick.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <Button
                variant="outline"
                size="sm"
                className="flex-1 justify-start gap-2 font-normal"
              />
            }
          >
            <CalendarIcon className="size-4" />
            {dueDate ? (
              formatDue(dueDate)
            ) : (
              <span className="text-muted-foreground">Add due date</span>
            )}
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={selected}
              onSelect={onSelect}
              autoFocus
            />
          </PopoverContent>
        </Popover>
        {dueDate && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Clear due date"
            onClick={() => updateCard.mutate({ cardId, dueDate: null })}
          >
            <XIcon />
          </Button>
        )}
      </div>
    </section>
  );
}
