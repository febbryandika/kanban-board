"use client";

import { memo, useRef, useState } from "react";
import type {
  DraggableAttributes,
  DraggableSyntheticListeners,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { GripVertical, TriangleAlert } from "lucide-react";

import { Input } from "@/components/ui/input";
import { useRenameColumn } from "@/hooks/useColumnMutations";
import { cn } from "@/lib/utils";
import type { BoardColumnWithCards, BoardMemberInfo } from "@/types/board";

import { AddCardForm } from "./add-card-form";
import { CardItem } from "./card-item";
import { ColumnMenu } from "./column-menu";
import { SortableCard } from "./sortable-card";

export type ColumnDragHandle = {
  attributes: DraggableAttributes;
  listeners: DraggableSyntheticListeners;
};

function BoardColumnImpl({
  boardId,
  column,
  members,
  dragHandle,
  isOverlay = false,
  isCardOver = false,
  hiddenCount = 0,
  isFiltering = false,
}: {
  boardId: string;
  column: BoardColumnWithCards;
  members?: BoardMemberInfo[];
  dragHandle?: ColumnDragHandle;
  isOverlay?: boolean;
  isCardOver?: boolean;
  /** Cards filtered out of this column, for the empty-state hint. */
  hiddenCount?: number;
  isFiltering?: boolean;
}) {
  const [isRenaming, setIsRenaming] = useState(false);

  // `column.cards` is already the filtered view; the WIP limit is about real
  // work in the column, so it counts visible + hidden.
  const totalCards = column.cards.length + hiddenCount;
  const overWip = column.wip !== null && totalCards > column.wip;

  return (
    <div
      className={cn(
        "flex max-h-full w-[290px] shrink-0 flex-col gap-2.5 rounded-xl border p-2.5 transition-colors",
        isCardOver ? "border-brand bg-brand-soft" : "bg-secondary",
      )}
      data-testid="board-column"
      data-column-name={column.name}
    >
      <div className="flex items-center gap-1.5 px-1 pt-px">
        {isRenaming ? (
          <RenameColumnInput
            boardId={boardId}
            columnId={column.id}
            currentName={column.name}
            onDone={() => setIsRenaming(false)}
          />
        ) : (
          <>
            <div
              className="flex min-w-0 flex-1 items-center gap-1.5 touch-none select-none [cursor:grab] active:[cursor:grabbing]"
              {...dragHandle?.attributes}
              {...dragHandle?.listeners}
              aria-label={`Reorder column ${column.name}`}
            >
              <GripVertical
                className="size-3 shrink-0 text-text-3"
                aria-hidden
              />
              {/* Double-click to rename, matching the prototype; the column menu
               * keeps the discoverable path. */}
              <h2
                onDoubleClick={() => setIsRenaming(true)}
                title="Double-click to rename"
                className="min-w-0 flex-1 truncate text-[13px] font-semibold tracking-[-0.01em]"
              >
                {column.name}
              </h2>
            </div>
            <span
              title={
                column.wip !== null ? `WIP limit ${column.wip}` : "No WIP limit"
              }
              className={cn(
                "shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap",
                overWip
                  ? "bg-warn-soft text-warn"
                  : "bg-surface-3 text-muted-foreground",
              )}
            >
              {column.wip !== null
                ? `${totalCards}/${column.wip}`
                : column.cards.length}
            </span>
            <ColumnMenu
              boardId={boardId}
              columnId={column.id}
              columnName={column.name}
              wip={column.wip}
              onRename={() => setIsRenaming(true)}
            />
          </>
        )}
      </div>

      {overWip && (
        <div className="flex items-start gap-1.5 rounded-md bg-warn-soft px-2.5 py-2 text-[11.5px] font-medium text-warn">
          <TriangleAlert className="mt-px size-[13px] shrink-0" aria-hidden />
          <span>
            Over the {column.wip}-card limit — finish something before starting
            more.
          </span>
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-px">
        {column.cards.length === 0 ? (
          <div
            className={cn(
              "flex flex-col items-center gap-1 rounded-lg border border-dashed px-3 py-5 text-center",
              isCardOver ? "border-brand" : "border-border-strong",
            )}
          >
            <span className="text-[12.5px] font-medium text-muted-foreground">
              {isFiltering && hiddenCount > 0
                ? "Nothing matches here"
                : "Empty for now"}
            </span>
            <span className="text-[11.5px] leading-snug text-text-3">
              {isFiltering && hiddenCount > 0
                ? `Clear a filter to see ${hiddenCount} hidden ${hiddenCount === 1 ? "card" : "cards"}.`
                : "Drop a card here, or add one below."}
            </span>
          </div>
        ) : isOverlay ? (
          column.cards.map((card) => (
            <CardItem
              key={card.id}
              boardId={boardId}
              card={card}
              members={members}
            />
          ))
        ) : (
          <SortableContext
            items={column.cards.map((c) => c.id)}
            strategy={verticalListSortingStrategy}
          >
            {column.cards.map((card) => (
              <SortableCard
                key={card.id}
                boardId={boardId}
                card={card}
                members={members}
              />
            ))}
          </SortableContext>
        )}
        {/* Append guide when a card hovers the column's empty area below the cards. */}
        {!isOverlay && isCardOver && column.cards.length > 0 && (
          <span
            aria-hidden
            className="pointer-events-none h-0.5 rounded-full bg-brand"
          />
        )}
      </div>

      <AddCardForm boardId={boardId} columnId={column.id} />
    </div>
  );
}

export const BoardColumn = memo(BoardColumnImpl);

/** Inline rename input shown in the column header. Commits once on Enter or
 * blur; Escape cancels without saving (the guard ref prevents the unmount-blur
 * from double-committing). */
function RenameColumnInput({
  boardId,
  columnId,
  currentName,
  onDone,
}: {
  boardId: string;
  columnId: string;
  currentName: string;
  onDone: () => void;
}) {
  const [value, setValue] = useState(currentName);
  const renameColumn = useRenameColumn(boardId);
  const settled = useRef(false);

  function commit() {
    if (settled.current) return;
    settled.current = true;
    const name = value.trim();
    if (name && name !== currentName) {
      renameColumn.mutate({ columnId, name });
    }
    onDone();
  }

  function cancel() {
    settled.current = true; // stop the unmount blur from committing
    onDone();
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        commit();
      }}
      className="flex-1"
    >
      <Input
        autoFocus
        value={value}
        maxLength={40}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Escape") cancel();
        }}
        className="h-[26px] border-brand text-[13px] font-semibold ring-3 ring-brand-soft"
        aria-label="Column name"
      />
    </form>
  );
}
