import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { cards, columns } from "@/db/schema";
import { requireSession, requireMember, errorResponse } from "@/lib/auth";
import { withApiLogging } from "@/lib/api-logging";
import { recordBoardChange } from "@/lib/board-activity";
import type { NewActivity } from "@/db/schema";

export const POST = withApiLogging("columns.archiveAll", archiveAllCards);

/**
 * POST archive every card in a column ("Archive all cards" in the column menu).
 *
 * One UPDATE rather than N client-side PATCHes. Soft delete only — the rows keep
 * their `sortOrder`, so restoring from `/archive` puts each card back where it was.
 */
async function archiveAllCards(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    // Session first, so an unauthenticated caller can't probe column existence.
    await requireSession();

    const [column] = await db
      .select({ id: columns.id, boardId: columns.boardId, name: columns.name })
      .from(columns)
      .where(eq(columns.id, id))
      .limit(1);
    if (!column) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Column not found" } },
        { status: 404 },
      );
    }

    const { session } = await requireMember(column.boardId);

    const archived = await db
      .update(cards)
      .set({ isArchived: true })
      .where(and(eq(cards.columnId, column.id), eq(cards.isArchived, false)))
      .returning({ id: cards.id });

    const rows: NewActivity[] = archived.map((c) => ({
      boardId: column.boardId,
      cardId: c.id,
      userId: session.user.id,
      type: "archived" as const,
      meta: { column: column.name },
    }));
    await recordBoardChange(column.boardId, rows);

    return NextResponse.json({ columnId: column.id, archived: archived.length });
  } catch (e) {
    return errorResponse(e);
  }
}
