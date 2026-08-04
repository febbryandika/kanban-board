"use client";

import { SlidersHorizontal } from "lucide-react";

import { cn } from "@/lib/utils";
import type { BoardFilters } from "@/hooks/useBoardFilters";
import type { BoardDetail } from "@/types/board";

import { BoardMemberStack } from "./board-member-stack";
import { BoardSearch } from "./board-search";

/** Board chrome: colour chip, title, card count, search, filter toggle, members. */
export function BoardHeader({
  board,
  filters,
  filtersOpen,
  onToggleFilters,
}: {
  board: BoardDetail;
  filters: BoardFilters;
  filtersOpen: boolean;
  onToggleFilters: () => void;
}) {
  const totalCards = board.columns.reduce((n, c) => n + c.cards.length, 0);
  const visibleCards = filters.viewColumns.reduce(
    (n, c) => n + c.cards.length,
    0,
  );

  const meta = board.columns.length
    ? filters.isFiltering
      ? `${visibleCards} of ${totalCards} cards`
      : `${totalCards} ${totalCards === 1 ? "card" : "cards"}`
    : "empty board";

  return (
    <header className="flex min-h-[57px] shrink-0 items-center gap-2.5 border-b bg-card px-[18px] py-3">
      <span
        aria-hidden
        className="size-[11px] shrink-0 rounded-[3.5px]"
        style={{ backgroundColor: board.bgColor }}
      />
      {/* Stays an <h1> with the board name: create-board.spec.ts asserts it. */}
      <h1 className="truncate text-[15px] font-semibold tracking-[-0.015em]">
        {board.name}
      </h1>
      <span className="shrink-0 font-mono text-[11.5px] whitespace-nowrap text-text-3">
        {meta}
      </span>

      <div className="flex-1" />

      <div className="flex items-center gap-2">
        <BoardSearch value={filters.query} onChange={filters.setQuery} />

        <button
          type="button"
          onClick={onToggleFilters}
          aria-expanded={filtersOpen}
          className={cn(
            "flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[13px] font-medium transition-colors",
            filters.activeCount > 0
              ? "border-brand bg-brand-soft text-brand"
              : "border-border-strong bg-secondary text-muted-foreground hover:text-foreground",
          )}
        >
          <SlidersHorizontal className="size-3.5" aria-hidden />
          Filter
          {filters.activeCount > 0 && (
            <span className="font-mono text-[11px]">{filters.activeCount}</span>
          )}
        </button>

        <BoardMemberStack
          boardId={board.id}
          boardName={board.name}
          members={board.members}
          currentUserId={board.currentUserId}
        />
      </div>
    </header>
  );
}
