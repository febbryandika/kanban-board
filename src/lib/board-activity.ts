import { eq, inArray, sql } from "drizzle-orm";

import { db } from "@/db";
import { activity, boards, type Card, type NewActivity } from "@/db/schema";
import { logger, serializeError } from "@/lib/logger";
import type { UpdateCardInput } from "@/lib/validations";

/**
 * Audit-trail + freshness writes that hang off a successful mutation.
 *
 * These are deliberately *not* part of the caller's transaction: a card move
 * that succeeded must never be rolled back because its bookkeeping failed.
 * `recordBoardChange` therefore swallows and logs errors rather than throwing.
 *
 * They are still awaited, not fire-and-forget — on a serverless runtime the
 * process can be frozen the moment the response is returned, which would drop
 * an un-awaited write.
 */

/** Batch-insert activity rows. No-op on an empty list. */
export async function recordActivity(rows: NewActivity[]): Promise<void> {
  if (rows.length === 0) return;
  await db.insert(activity).values(rows);
}

/** Bump `boards.updatedAt` so the boards list can show "edited 12m ago". */
export async function touchBoard(boardId: string): Promise<void> {
  await db
    .update(boards)
    .set({ updatedAt: sql`now()` })
    .where(eq(boards.id, boardId));
}

/** Same, for a mutation that can span several boards (currently none, but the
 * archive/calendar surfaces are workspace-wide, so keep it symmetric). */
export async function touchBoards(boardIds: string[]): Promise<void> {
  if (boardIds.length === 0) return;
  await db
    .update(boards)
    .set({ updatedAt: sql`now()` })
    .where(inArray(boards.id, boardIds));
}

/**
 * The call every mutating route handler makes after its main write: bump the
 * board's timestamp and append any activity rows, without ever failing the
 * request.
 */
export async function recordBoardChange(
  boardId: string,
  rows: NewActivity[] = [],
): Promise<void> {
  try {
    await Promise.all([touchBoard(boardId), recordActivity(rows)]);
  } catch (error) {
    logger.warn("activity.write_failed", {
      boardId,
      types: rows.map((r) => r.type),
      error: serializeError(error),
    });
  }
}

/**
 * Turn one `PATCH /api/cards/:id` into the activity rows it implies, by diffing
 * the request body against the pre-update row the handler already loaded.
 *
 * Deliberately silent about two things: a pure reorder inside a column (every
 * drag would bury the timeline) and description edits (high-frequency, low
 * signal — the description itself is right there in the modal).
 */
export function buildCardActivity({
  boardId,
  cardId,
  userId,
  before,
  patch,
  fromColumn,
  toColumn,
}: {
  boardId: string;
  cardId: string;
  userId: string;
  before: Card;
  patch: UpdateCardInput;
  fromColumn: string | null;
  toColumn: string | null;
}): NewActivity[] {
  const base = { boardId, cardId, userId } as const;
  const rows: NewActivity[] = [];

  if (patch.columnId && patch.columnId !== before.columnId) {
    rows.push({
      ...base,
      type: "moved",
      meta: { from: fromColumn, to: toColumn },
    });
  }

  if (patch.title !== undefined && patch.title !== before.title) {
    rows.push({
      ...base,
      type: "renamed",
      meta: { from: before.title, to: patch.title },
    });
  }

  if (patch.assigneeId !== undefined && patch.assigneeId !== before.assigneeId) {
    rows.push(
      patch.assigneeId === null
        ? { ...base, type: "unassigned", meta: null }
        : { ...base, type: "assigned", meta: { assigneeId: patch.assigneeId } },
    );
  }

  if (patch.dueDate !== undefined) {
    const nextIso = patch.dueDate === null ? null : new Date(patch.dueDate).toISOString();
    const prevIso = before.dueDate ? before.dueDate.toISOString() : null;
    if (nextIso !== prevIso) {
      rows.push(
        nextIso === null
          ? { ...base, type: "due_cleared", meta: null }
          : { ...base, type: "due_set", meta: { dueDate: nextIso } },
      );
    }
  }

  return rows;
}
