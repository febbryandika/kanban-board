import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { activity, user } from "@/db/schema";
import { errorResponse } from "@/lib/auth";
import { withApiLogging } from "@/lib/api-logging";
import { loadCardForMember } from "@/lib/cards";
import type { CardActivityEntry } from "@/types/board";

/** How many timeline entries the modal shows. A heavily-dragged card can
 * accumulate thousands of rows; the timeline only ever displays the recent tail. */
const ACTIVITY_LIMIT = 50;

export const GET = withApiLogging("cardActivity.list", listActivity);

/**
 * GET a card's activity timeline, newest first. Deliberately its own endpoint
 * rather than part of `GET /api/boards/:id`: activity is per-card and unbounded,
 * so folding it into the board payload would multiply it by every card on the
 * board on every load. Fetched when the card modal opens, like comments.
 */
async function listActivity(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    // Gives session + membership + the 404 shape in one call.
    const { notFound } = await loadCardForMember(id);
    if (notFound) return notFound;

    const rows = await db
      .select({
        id: activity.id,
        type: activity.type,
        meta: activity.meta,
        createdAt: activity.createdAt,
        userId: activity.userId,
        // Joined at read time so a display-name change is reflected everywhere,
        // rather than denormalized onto each row.
        actorName: user.name,
      })
      .from(activity)
      .innerJoin(user, eq(activity.userId, user.id))
      .where(eq(activity.cardId, id))
      .orderBy(desc(activity.createdAt))
      .limit(ACTIVITY_LIMIT);

    const payload: CardActivityEntry[] = rows.map((r) => ({
      id: r.id,
      type: r.type,
      meta: r.meta ?? null,
      actorName: r.actorName,
      createdAt: r.createdAt.toISOString(),
    }));

    return NextResponse.json(payload);
  } catch (e) {
    return errorResponse(e);
  }
}
