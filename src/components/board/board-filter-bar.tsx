"use client";

import { cn, getInitials } from "@/lib/utils";
import type { BoardFilters } from "@/hooks/useBoardFilters";
import type { BoardLabel, BoardMemberInfo } from "@/types/board";

/** Collapsible filter row under the board header: label pills and assignee
 * pills, both multi-select, plus "Clear all". */
export function BoardFilterBar({
  labels,
  members,
  filters,
}: {
  labels: BoardLabel[];
  members: BoardMemberInfo[];
  filters: BoardFilters;
}) {
  const nothingToFilter = labels.length === 0 && members.length === 0;
  if (nothingToFilter) {
    return (
      <div className="flex items-center gap-2 border-b bg-secondary px-[18px] py-3 text-[12px] text-muted-foreground">
        No labels or members on this board yet — nothing to filter by.
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-[18px] gap-y-2.5 border-b bg-secondary px-[18px] py-2.5">
      {labels.length > 0 && (
        <div className="flex flex-wrap items-center gap-[7px]">
          <FilterHeading>Labels</FilterHeading>
          {labels.map((label) => {
            const on = filters.labelIds.includes(label.id);
            return (
              <button
                key={label.id}
                type="button"
                aria-pressed={on}
                onClick={() => filters.toggleLabel(label.id)}
                className={cn(
                  "flex h-[26px] items-center gap-[5px] rounded-full border px-2.5 text-[12px] font-medium transition-colors",
                  on
                    ? "text-foreground"
                    : "border-border-strong bg-card text-muted-foreground hover:text-foreground",
                )}
                style={
                  on
                    ? {
                        borderColor: label.color,
                        // 12% tint of the label colour, so the pill reads as
                        // "this label" without fighting the text.
                        backgroundColor: `color-mix(in oklab, ${label.color} 14%, transparent)`,
                      }
                    : undefined
                }
              >
                <span
                  aria-hidden
                  className="size-[7px] rounded-full"
                  style={{ backgroundColor: label.color }}
                />
                {label.name}
              </button>
            );
          })}
        </div>
      )}

      {members.length > 0 && (
        <div className="flex flex-wrap items-center gap-[7px]">
          <FilterHeading>Assignee</FilterHeading>
          {members.map((m) => {
            const on = filters.assigneeIds.includes(m.userId);
            return (
              <button
                key={m.userId}
                type="button"
                aria-pressed={on}
                onClick={() => filters.toggleAssignee(m.userId)}
                className={cn(
                  "flex h-[26px] items-center gap-1.5 rounded-full border py-0 pr-2.5 pl-1 text-[12px] font-medium transition-colors",
                  on
                    ? "border-brand bg-brand-soft text-brand"
                    : "border-border-strong bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  aria-hidden
                  className="flex size-[18px] items-center justify-center rounded-full bg-surface-3 text-[9px] font-semibold text-muted-foreground"
                >
                  {getInitials(m.name)}
                </span>
                {m.name.split(" ")[0]}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex-1" />
      <button
        type="button"
        onClick={filters.clearAll}
        disabled={!filters.isFiltering}
        className="h-[26px] rounded-md border border-border-strong bg-card px-2.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50 disabled:hover:text-muted-foreground"
      >
        Clear all
      </button>
    </div>
  );
}

function FilterHeading({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[11px] font-semibold tracking-[0.05em] text-text-3 uppercase">
      {children}
    </span>
  );
}
