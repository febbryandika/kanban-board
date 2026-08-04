"use client";

import { useEffect, useState } from "react";
import { Archive } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useArchiveCard } from "@/hooks/useCardMutations";
import { useBoard } from "@/hooks/useBoard";
import { useUpdateCard } from "@/hooks/useUpdateCard";
import { dueInfo } from "@/lib/due-date";
import { useUiStore } from "@/stores/ui";
import type { BoardCardItem, BoardDetail } from "@/types/board";

import { CardActivity } from "./card-activity";
import { CardAssignee } from "./card-assignee";
import { CardComments } from "./card-comments";
import { CardDescription } from "./card-description";
import { CardDueDate } from "./card-due-date";
import { CardLabels } from "./card-labels";

/** The card detail modal. Mounted once on the board; it reads the active card id
 * from the UI store and pulls the card from the shared `['board', boardId]` cache,
 * so optimistic field edits show instantly and there's a single source of truth. */
export function CardModal({ boardId }: { boardId: string }) {
  const activeCardId = useUiStore((s) => s.activeCardId);
  const closeCard = useUiStore((s) => s.closeCard);
  const { data } = useBoard(boardId);

  const card =
    activeCardId && data
      ? (data.columns
          .flatMap((c) => c.cards)
          .find((c) => c.id === activeCardId) ?? null)
      : null;

  // If the active card vanished (archived/deleted by a refetch), close the modal.
  useEffect(() => {
    if (activeCardId && data && !card) closeCard();
  }, [activeCardId, data, card, closeCard]);

  return (
    <Dialog
      open={Boolean(card)}
      onOpenChange={(open) => {
        if (!open) closeCard();
      }}
    >
      {card && data && (
        <CardModalContent boardId={boardId} card={card} board={data} />
      )}
    </Dialog>
  );
}

function CardModalContent({
  boardId,
  card,
  board,
}: {
  boardId: string;
  card: BoardCardItem;
  board: BoardDetail;
}) {
  const currentMember = board.members.find(
    (m) => m.userId === board.currentUserId,
  );
  const currentUser = {
    userId: board.currentUserId,
    name: currentMember?.name ?? "You",
  };
  const column = board.columns.find((c) => c.id === card.columnId);
  const archiveCard = useArchiveCard(boardId);
  const closeCard = useUiStore((s) => s.closeCard);

  const due = card.dueDate ? dueInfo(card.dueDate) : null;
  const meta = [
    due ? `Due ${due.label}` : "No due date",
    card.commentCount === 0
      ? "no comments yet"
      : card.commentCount === 1
        ? "1 comment"
        : `${card.commentCount} comments`,
  ].join(" · ");

  return (
    <DialogContent className="flex max-h-[86vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[840px]">
      <DialogHeader className="flex-row items-start gap-3 border-b px-5 pt-[18px] pb-4">
        <div className="flex min-w-0 flex-1 flex-col gap-[7px]">
          <DialogTitle render={<div />}>
            <CardTitleEditor
              boardId={boardId}
              cardId={card.id}
              title={card.title}
            />
          </DialogTitle>
          <div className="flex items-center gap-[7px] text-[12px] text-muted-foreground">
            {column && (
              <span className="inline-flex rounded-full bg-secondary px-2 py-0.5 font-medium">
                {column.name}
              </span>
            )}
            <span className="text-text-3">·</span>
            <span>{meta}</span>
          </div>
        </div>
        <DialogDescription className="sr-only">
          Edit this card&apos;s labels, due date, assignee, description, and
          comments.
        </DialogDescription>
      </DialogHeader>

      <div className="grid min-h-0 flex-1 sm:grid-cols-[1fr_262px]">
        <div className="flex min-w-0 flex-col gap-5 overflow-y-auto px-5 pt-[18px] pb-6">
          <CardDescription
            boardId={boardId}
            cardId={card.id}
            description={card.description}
          />
          <CardComments
            cardId={card.id}
            currentUser={currentUser}
            canModerate={board.role === "owner"}
          />
          <CardActivity cardId={card.id} />
        </div>

        <div className="flex min-w-0 flex-col gap-4 overflow-y-auto border-t bg-secondary p-[18px] sm:border-t-0 sm:border-l">
          <CardLabels
            boardId={boardId}
            cardId={card.id}
            cardLabels={card.labels}
            boardLabels={board.labels}
          />
          <CardDueDate
            boardId={boardId}
            cardId={card.id}
            dueDate={card.dueDate}
          />
          <CardAssignee
            boardId={boardId}
            cardId={card.id}
            assigneeId={card.assigneeId}
            members={board.members}
          />

          <div className="flex-1" />
          <button
            type="button"
            onClick={() => {
              archiveCard.mutate(card.id);
              closeCard();
            }}
            className="flex h-8 items-center justify-center gap-2 rounded-md border border-border-strong bg-card text-[12.5px] font-medium text-destructive transition-colors hover:border-destructive hover:bg-danger-soft"
          >
            <Archive className="size-3.5" aria-hidden />
            Archive this card
          </button>
        </div>
      </div>
    </DialogContent>
  );
}

function CardTitleEditor({
  boardId,
  cardId,
  title,
}: {
  boardId: string;
  cardId: string;
  title: string;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(title);
  const updateCard = useUpdateCard(boardId);

  function startEdit() {
    setValue(title);
    setEditing(true);
  }

  function commit() {
    const next = value.trim();
    if (next && next !== title) {
      updateCard.mutate({ cardId, title: next });
    }
    setEditing(false);
  }

  if (editing) {
    return (
      <Input
        autoFocus
        value={value}
        maxLength={200}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "Escape") {
            setEditing(false);
          }
        }}
        className="-mx-1.5 h-auto border-border-strong bg-secondary px-1.5 py-0.5 text-[19px] font-semibold tracking-[-0.02em]"
        aria-label="Card title"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={startEdit}
      title="Click to rename"
      className="-mx-1.5 rounded-md border border-transparent px-1.5 py-0.5 text-left text-[19px] font-semibold tracking-[-0.02em] transition-colors hover:bg-secondary"
    >
      {title}
    </button>
  );
}
