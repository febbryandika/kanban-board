import { NextResponse } from "next/server";
import { and, asc, eq, gte, lte } from "drizzle-orm";

import { db } from "@/db";
import { boardMembers, boards, cards, columns } from "@/db/schema";
import { requireSession, errorResponse } from "@/lib/auth";
import { withApiLogging } from "@/lib/api-logging";
import { calendarRangeSchema } from "@/lib/validations";
import type { CalendarCard } from "@/types/board";

export const GET = withApiLogging("calendar.list", listCalendar);

/**
 * GET every dated, non-archived card in a window, across the boards the
 * signed-in user belongs to.
 *
 * AUTHORIZATION NOTE: like `/api/archive`, this is workspace-wide, so there is
 * no single board to pass to `requireMember`. The `board_members` join IS the
 * membership check, applied per-row — equivalent to `requireMember` for every
 * board the query can touch.
 */
async function listCalendar(req: Request) {
  try {
    const session = await requireSession();

    const url = new URL(req.url);
    const parsed = calendarRangeSchema.safeParse({
      from: url.searchParams.get("from"),
      to: url.searchParams.get("to"),
    });
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION",
            message: parsed.error.issues[0]?.message ?? "Invalid range",
          },
        },
        { status: 400 },
      );
    }

    const rows = await db
      .select({
        id: cards.id,
        title: cards.title,
        dueDate: cards.dueDate,
        boardId: boards.id,
        boardName: boards.name,
        boardColor: boards.bgColor,
        columnName: columns.name,
      })
      .from(cards)
      .innerJoin(columns, eq(cards.columnId, columns.id))
      .innerJoin(boards, eq(columns.boardId, boards.id))
      .innerJoin(boardMembers, eq(boardMembers.boardId, boards.id))
      .where(
        and(
          eq(boardMembers.userId, session.user.id),
          eq(cards.isArchived, false),
          gte(cards.dueDate, new Date(parsed.data.from)),
          lte(cards.dueDate, new Date(parsed.data.to)),
        ),
      )
      .orderBy(asc(cards.dueDate));

    const payload: CalendarCard[] = rows.map((r) => ({
      id: r.id,
      title: r.title,
      // `gte(dueDate, …)` already excludes nulls, so this is never null here.
      dueDate: r.dueDate!.toISOString(),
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
