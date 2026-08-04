import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { boardMembers, boards, cards, columns } from "@/db/schema";
import { requireSession, errorResponse } from "@/lib/auth";
import { withApiLogging } from "@/lib/api-logging";
import type { ArchivedCard } from "@/types/board";

export const GET = withApiLogging("archive.list", listArchived);

/**
 * GET every archived card across the boards the signed-in user belongs to.
 *
 * AUTHORIZATION NOTE: this is one of only two handlers that cannot call
 * `requireMember(boardId)` — the view is workspace-wide, so there is no single
 * board id to check. The `board_members` join below IS the membership check: a
 * row can only be returned if the session user has a membership row for the
 * card's board, which is exactly what `requireMember` asserts, applied per-row.
 *
 * Restoring reuses `PATCH /api/cards/:id/archive { isArchived: false }`, which
 * goes through `loadCardForMember` — no separate mutation endpoint exists.
 */
async function listArchived() {
  try {
    const session = await requireSession();

    const rows = await db
      .select({
        id: cards.id,
        title: cards.title,
        boardId: boards.id,
        boardName: boards.name,
        boardColor: boards.bgColor,
        columnName: columns.name,
        archivedAt: cards.createdAt,
      })
      .from(cards)
      .innerJoin(columns, eq(cards.columnId, columns.id))
      .innerJoin(boards, eq(columns.boardId, boards.id))
      .innerJoin(boardMembers, eq(boardMembers.boardId, boards.id))
      .where(
        and(
          eq(boardMembers.userId, session.user.id),
          eq(cards.isArchived, true),
        ),
      )
      .orderBy(desc(cards.createdAt));

    const payload: ArchivedCard[] = rows.map((r) => ({
      id: r.id,
      title: r.title,
      boardId: r.boardId,
      boardName: r.boardName,
      boardColor: r.boardColor,
      columnName: r.columnName,
    }));

    return NextResponse.json(payload);
  } catch (e) {
    return errorResponse(e);
  }
}
