"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type Active,
  type DragEndEvent,
  type DragStartEvent,
  type Over,
} from "@dnd-kit/core";
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";

import { useBoard } from "@/hooks/useBoard";
import { useBoardFilters } from "@/hooks/useBoardFilters";
import { useMoveCard } from "@/hooks/useMoveCard";
import { useMoveColumn } from "@/hooks/useMoveColumn";
import { useUiStore } from "@/stores/ui";
import { ApiError } from "@/lib/api";
import { crossColumnDropKey, sameColumnDropKey } from "@/lib/drop-key";
import { keyBetween } from "@/lib/fractional";
import { Button } from "@/components/ui/button";

import { AddColumnForm } from "./add-column-form";
import { BoardColumn } from "./board-column";
import { BoardFilterBar } from "./board-filter-bar";
import { BoardHeader } from "./board-header";
import { BoardSkeleton } from "./board-skeleton";
import { CardItem } from "./card-item";
import { CardModal } from "./card-modal";
import { SortableColumn } from "./sortable-column";

type DragData =
  | { type: "column"; columnId: string; sortOrder: string }
  | { type: "card"; cardId: string; columnId: string; sortOrder: string };

function getDragData(node: Active | Over | null): DragData | undefined {
  return node?.data.current as DragData | undefined;
}

export function KanbanBoard({
  boardId,
  initialCardId = null,
}: {
  boardId: string;
  /** From `?card=` — opens that card's modal once the board has loaded. Used by
   * the calendar to deep-link into a card on a board it isn't showing. */
  initialCardId?: string | null;
}) {
  const { data, isPending, isError, error, refetch } = useBoard(boardId);
  const moveColumn = useMoveColumn(boardId);
  const moveCard = useMoveCard(boardId);
  const filters = useBoardFilters(data);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // The filtered view is the single source of truth for what the user can see,
  // so the drag math below reads it too. Using `data.columns` here while
  // rendering `viewColumns` would compute a sort key from positions the user
  // can't see, and the card would land somewhere they didn't drop it.
  const viewColumns = filters.viewColumns;

  const sensors = useSensors(
    // A small drag threshold so clicks (card menu, column menu, rename) still fire.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeType, setActiveType] = useState<"column" | "card" | null>(null);

  // Open the deep-linked card once, after the board resolves. Keyed on the id so
  // navigating to a different ?card= re-opens; the guard stops it from fighting
  // the user if they close the modal and the board refetches.
  const openCard = useUiStore((s) => s.openCard);
  const openedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!initialCardId || !data) return;
    if (openedRef.current === initialCardId) return;
    const exists = data.columns.some((c) =>
      c.cards.some((card) => card.id === initialCardId),
    );
    if (!exists) return;
    openedRef.current = initialCardId;
    openCard(initialCardId);
  }, [initialCardId, data, openCard]);

  const onDragStart = useCallback((e: DragStartEvent) => {
    const d = getDragData(e.active);
    if (!d) return;
    setActiveId(e.active.id as string);
    setActiveType(d.type);
  }, []);

  const onDragCancel = useCallback(() => {
    setActiveId(null);
    setActiveType(null);
  }, []);

  const onDragEnd = useCallback(
    (e: DragEndEvent) => {
      const { active, over } = e;
      setActiveId(null);
      setActiveType(null);
      if (!over || !data) return;

      const activeData = getDragData(active);
      const overData = getDragData(over);
      if (!activeData || !overData) return;

      // --- Column reorder. `over` may be a column or a card; use its columnId. ---
      if (activeData.type === "column") {
        const targetColumnId = overData.columnId;
        if (targetColumnId === activeData.columnId) return;
        const cols = viewColumns;
        const oldIndex = cols.findIndex((c) => c.id === activeData.columnId);
        const newIndex = cols.findIndex((c) => c.id === targetColumnId);
        if (oldIndex === -1 || newIndex === -1) return;
        const reordered = arrayMove(cols, oldIndex, newIndex);
        const pos = reordered.findIndex((c) => c.id === activeData.columnId);
        const sortOrder = keyBetween(
          reordered[pos - 1]?.sortOrder ?? null,
          reordered[pos + 1]?.sortOrder ?? null,
        );
        moveColumn.mutate({ columnId: activeData.columnId, sortOrder });
        return;
      }

      // --- Card move (within or across columns). ---
      // The sort key is computed in `@/lib/drop-key`, which anchors on the
      // VISIBLE list (what the user dropped relative to) but reads keys from the
      // REAL column, so a filter can't make the card land off-target or collide
      // with a hidden card's key. Both lists are passed in for that reason.
      const cardId = activeData.cardId;
      const sourceColumnId = activeData.columnId;
      const targetColumnId = overData.columnId;
      const visibleTarget = viewColumns.find((c) => c.id === targetColumnId);
      const realTarget = data.columns.find((c) => c.id === targetColumnId);
      if (!visibleTarget || !realTarget) return;

      const overCardId = overData.type === "card" ? (over.id as string) : null;

      const sortOrder =
        sourceColumnId === targetColumnId
          ? sameColumnDropKey({
              visibleCards: visibleTarget.cards,
              realCards: realTarget.cards,
              cardId,
              overCardId,
            })
          : crossColumnDropKey({
              visibleTargetCards: visibleTarget.cards,
              realTargetCards: realTarget.cards,
              cardId,
              overCardId,
            });

      if (sortOrder === null) return; // no-op drop

      moveCard.mutate({ cardId, columnId: targetColumnId, sortOrder });
    },
    [data, viewColumns, moveColumn, moveCard],
  );

  if (isPending) return <BoardSkeleton />;

  if (isError) {
    return <BoardErrorState error={error} onRetry={() => refetch()} />;
  }

  const activeColumn =
    activeType === "column"
      ? (viewColumns.find((c) => c.id === activeId) ?? null)
      : null;
  const activeCard =
    activeType === "card"
      ? (viewColumns.flatMap((c) => c.cards).find((c) => c.id === activeId) ??
        null)
      : null;

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <BoardHeader
        board={data}
        filters={filters}
        filtersOpen={filtersOpen}
        onToggleFilters={() => setFiltersOpen((v) => !v)}
      />
      {filtersOpen && (
        <BoardFilterBar
          labels={data.labels}
          members={data.members}
          filters={filters}
        />
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={pointerWithin}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
      >
        <div className="flex min-h-0 flex-1 items-start gap-3.5 overflow-x-auto p-[18px]">
          <SortableContext
            items={viewColumns.map((c) => c.id)}
            strategy={horizontalListSortingStrategy}
          >
            {viewColumns.map((column) => (
              <SortableColumn
                key={column.id}
                boardId={boardId}
                column={column}
                members={data.members}
                hiddenCount={filters.hiddenByColumn.get(column.id) ?? 0}
                isFiltering={filters.isFiltering}
              />
            ))}
          </SortableContext>
          <AddColumnForm boardId={boardId} />
          {data.columns.length === 0 && (
            <EmptyBoardHint />
          )}
        </div>

        <DragOverlay>
          {activeColumn ? (
            <BoardColumn
              boardId={boardId}
              column={activeColumn}
              members={data.members}
              isOverlay
            />
          ) : activeCard ? (
            <CardItem boardId={boardId} card={activeCard} members={data.members} />
          ) : null}
        </DragOverlay>
      </DndContext>

      <CardModal boardId={boardId} />
    </main>
  );
}

/** Shown when a board has no columns at all — the prototype's "A blank board.
 * Nice." state, rendered inline beside the add-column affordance. */
function EmptyBoardHint() {
  return (
    <div className="flex flex-col items-center gap-3.5 self-center px-6 py-10 text-center">
      <div aria-hidden className="flex gap-2 opacity-50">
        <span className="h-[74px] w-14 rounded-md border border-dashed border-border-strong" />
        <span className="h-[58px] w-14 rounded-md border border-dashed border-border-strong" />
        <span className="h-[88px] w-14 rounded-md border border-dashed border-border-strong" />
      </div>
      <div className="flex flex-col items-center gap-1">
        <span className="text-[15px] font-semibold tracking-[-0.015em]">
          A blank board. Nice.
        </span>
        <span className="max-w-[34ch] text-[13px] leading-relaxed text-muted-foreground">
          Start with three stages — something like Ideas, Doing, Shipped — and
          fill them in as you go.
        </span>
      </div>
    </div>
  );
}

function BoardErrorState({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry: () => void;
}) {
  let message = "Something went wrong loading this board.";
  let showRetry = true;

  if (error instanceof ApiError) {
    if (error.status === 403) {
      message = "You don't have access to this board.";
      showRetry = false;
    } else if (error.status === 404) {
      message = "Board not found.";
      showRetry = false;
    } else if (error.status === 401) {
      message = "Please sign in to view this board.";
      showRetry = false;
    }
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
      <p className="text-sm text-muted-foreground">{message}</p>
      <div className="flex items-center gap-2">
        {showRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href="/boards" />}
        >
          Back to boards
        </Button>
      </div>
    </div>
  );
}
