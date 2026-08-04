import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { cardLabels, labels } from "@/db/schema";
import { errorResponse } from "@/lib/auth";
import { withApiLogging } from "@/lib/api-logging";
import { recordBoardChange } from "@/lib/board-activity";
import { loadCardForMember } from "@/lib/cards";
import { cardLabelSchema } from "@/lib/validations";

export const POST = withApiLogging("cardLabels.add", addCardLabel);
export const DELETE = withApiLogging("cardLabels.remove", removeCardLabel);

function isUniqueViolation(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    "code" in e &&
    (e as { code?: string }).code === "23505"
  );
}

/** POST apply a label to a card. The label must belong to the card's board. */
async function addCardLabel(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const { boardId, session, notFound } = await loadCardForMember(id);
    if (notFound) return notFound;

    const parsed = cardLabelSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION",
            message: parsed.error.issues[0]?.message ?? "Invalid input",
          },
        },
        { status: 400 },
      );
    }

    const [label] = await db
      .select({ id: labels.id, name: labels.name })
      .from(labels)
      .where(
        and(eq(labels.id, parsed.data.labelId), eq(labels.boardId, boardId)),
      )
      .limit(1);
    if (!label) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Label not found" } },
        { status: 404 },
      );
    }

    let applied = true;
    try {
      await db
        .insert(cardLabels)
        .values({ cardId: id, labelId: parsed.data.labelId });
    } catch (e) {
      // uq_card_label race: the label is already applied — treat as success,
      // but don't log a second "added" event for it.
      if (!isUniqueViolation(e)) throw e;
      applied = false;
    }

    await recordBoardChange(
      boardId,
      applied
        ? [
            {
              boardId,
              cardId: id,
              userId: session.user.id,
              type: "label_added",
              meta: { label: label.name },
            },
          ]
        : [],
    );

    return NextResponse.json({ cardId: id, labelId: parsed.data.labelId });
  } catch (e) {
    return errorResponse(e);
  }
}

/** DELETE remove a label from a card. */
async function removeCardLabel(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const { boardId, session, notFound } = await loadCardForMember(id);
    if (notFound) return notFound;

    const parsed = cardLabelSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION",
            message: parsed.error.issues[0]?.message ?? "Invalid input",
          },
        },
        { status: 400 },
      );
    }

    const [label] = await db
      .select({ name: labels.name })
      .from(labels)
      .where(eq(labels.id, parsed.data.labelId))
      .limit(1);

    const removed = await db
      .delete(cardLabels)
      .where(
        and(
          eq(cardLabels.cardId, id),
          eq(cardLabels.labelId, parsed.data.labelId),
        ),
      )
      .returning();

    await recordBoardChange(
      boardId,
      removed.length
        ? [
            {
              boardId,
              cardId: id,
              userId: session.user.id,
              type: "label_removed",
              meta: { label: label?.name ?? null },
            },
          ]
        : [],
    );

    return NextResponse.json({ cardId: id, labelId: parsed.data.labelId });
  } catch (e) {
    return errorResponse(e);
  }
}
