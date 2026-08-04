"use client";

import { memo } from "react";
import { Archive, MessageSquare } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useArchiveCard } from "@/hooks/useCardMutations";
import { useUiStore } from "@/stores/ui";
import { cn, getInitials } from "@/lib/utils";
import { DUE_TONE_CLASS, dueInfo } from "@/lib/due-date";
import type { BoardCardItem, BoardMemberInfo } from "@/types/board";

/** Card preview. Clicking opens the detail modal (via the UI store). Memoized so
 * a card move only re-renders the moved card and its columns, not the board. */
function CardItemImpl({
  boardId,
  card,
  members,
}: {
  boardId: string;
  card: BoardCardItem;
  members?: BoardMemberInfo[];
}) {
  const openCard = useUiStore((s) => s.openCard);
  const archiveCard = useArchiveCard(boardId);

  const assignee = card.assigneeId
    ? (members?.find((m) => m.userId === card.assigneeId) ?? null)
    : null;
  const due = card.dueDate ? dueInfo(card.dueDate) : null;
  const hasFooter = Boolean(due || card.assigneeId || card.commentCount > 0);
  // Optimistically-created cards carry a temp id until the server reconciles;
  // dim them and suppress interactions (open/archive) that need the real id.
  const isPending = card.id.startsWith("temp-");

  return (
    <div
      className={cn(
        "flex flex-col gap-[9px] rounded-lg border bg-card p-3 shadow-sm transition-[box-shadow,border-color,transform]",
        isPending
          ? "opacity-70"
          : "cursor-pointer hover:-translate-y-px hover:border-border-strong hover:shadow-md",
      )}
      onClick={isPending ? undefined : () => openCard(card.id)}
      aria-busy={isPending || undefined}
    >
      {card.labels.length > 0 && (
        <div className="flex flex-wrap gap-[5px]">
          {card.labels.map((l) => (
            <span
              key={l.id}
              className="inline-flex h-[19px] items-center gap-[5px] rounded-full px-2 text-[10.5px] font-semibold"
              style={{
                backgroundColor: `color-mix(in oklab, ${l.color} 16%, transparent)`,
                color: l.color,
              }}
            >
              <span
                aria-hidden
                className="size-1.5 rounded-full"
                style={{ backgroundColor: l.color }}
              />
              {l.name}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-start gap-1.5">
        <p className="flex-1 text-[13.5px] leading-snug font-medium tracking-[-0.008em]">
          {card.title}
        </p>
        {/* Archive moved onto the card face (it was a kebab menu). Stop the
         * click from also opening the modal. Hidden while pending. */}
        {!isPending && (
          <button
            type="button"
            aria-label="Archive card"
            title="Archive card"
            onClick={(e) => {
              e.stopPropagation();
              archiveCard.mutate(card.id);
            }}
            className="flex size-[22px] shrink-0 items-center justify-center rounded-sm text-text-3 transition-colors hover:bg-secondary hover:text-foreground"
          >
            <Archive className="size-[13px]" />
          </button>
        )}
      </div>

      {hasFooter && (
        <div className="flex items-center gap-2">
          {due && (
            <span
              className={cn(
                "inline-flex h-5 items-center rounded-sm px-1.5 text-[11px] font-medium",
                DUE_TONE_CLASS[due.tone],
              )}
            >
              {due.label}
            </span>
          )}
          {card.commentCount > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-text-3">
              <MessageSquare className="size-3" aria-hidden />
              {card.commentCount}
              <span className="sr-only">
                {card.commentCount === 1 ? "comment" : "comments"}
              </span>
            </span>
          )}
          <div className="flex-1" />
          {card.assigneeId &&
            (assignee ? (
              <Avatar size="sm" className="size-[23px]">
                <AvatarImage
                  src={assignee.image ?? undefined}
                  alt={assignee.name}
                />
                <AvatarFallback className="bg-brand-soft text-[9.5px] font-semibold text-brand">
                  {getInitials(assignee.name)}
                </AvatarFallback>
              </Avatar>
            ) : (
              <span
                className="size-[23px] rounded-full bg-surface-3"
                aria-label="Assignee"
              />
            ))}
        </div>
      )}
    </div>
  );
}

export const CardItem = memo(CardItemImpl);
