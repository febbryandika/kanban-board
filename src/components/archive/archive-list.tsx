"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { useArchivedCards, useRestoreCard } from "@/hooks/useArchivedCards";

/** Workspace-wide archive. Restoring reuses the existing archive endpoint in its
 * `isArchived: false` direction — the card returns to the column it left, since
 * archiving never cleared its sortOrder. */
export function ArchiveList() {
  const { data, isPending, isError, refetch } = useArchivedCards();
  const restore = useRestoreCard();

  if (isPending) {
    return (
      <div className="flex flex-col gap-2.5">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[62px] rounded-lg" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border-strong px-5 py-10 text-center">
        <span className="text-[14px] font-medium">
          Couldn&apos;t load the archive.
        </span>
        <button
          type="button"
          onClick={() => refetch()}
          className="text-[12.5px] font-medium text-brand underline underline-offset-2"
        >
          Try again
        </button>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-border-strong px-5 py-14 text-center">
        <span className="text-[14px] font-semibold">Nothing archived yet</span>
        <span className="max-w-[38ch] text-[12.5px] leading-relaxed text-muted-foreground">
          Archiving is a soft delete — cards you tuck away here can always come
          back.
        </span>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-2.5">
      {data.map((card) => (
        <li
          key={card.id}
          className="flex items-center gap-3 rounded-lg border bg-card px-3.5 py-3"
        >
          <span
            aria-hidden
            className="size-[9px] shrink-0 rounded-[3px]"
            style={{ backgroundColor: card.boardColor }}
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="truncate text-[13.5px] font-medium">
              {card.title}
            </span>
            <span className="truncate font-mono text-[11.5px] text-text-3">
              <Link
                href={`/board/${card.boardId}`}
                className="hover:text-foreground hover:underline"
              >
                {card.boardName}
              </Link>
              {" · was in "}
              {card.columnName}
            </span>
          </div>
          <button
            type="button"
            onClick={() => restore.mutate(card)}
            disabled={restore.isPending}
            className="flex h-[30px] shrink-0 items-center gap-1.5 rounded-md border border-border-strong bg-secondary px-3 text-[12.5px] font-medium transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
          >
            <RotateCcw className="size-3.5" aria-hidden />
            Restore
          </button>
        </li>
      ))}
    </ul>
  );
}
