import { and, eq, isNotNull, sql } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { boardMembers, boards, cards, columns } from "@/db/schema";
import { getSession, isAdmin } from "@/lib/auth";
import { AppSidebar } from "@/components/shell/app-sidebar";

/**
 * Shell for every signed-in surface: guards auth, then renders the sidebar
 * beside the page. Stays a Server Component so the sidebar's board list is a
 * direct query — no extra endpoint. `/board/[id]` lives in this group too, so
 * the shell is present there as well (route groups don't affect the URL).
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const sidebarBoards = await db
    .select({
      id: boards.id,
      name: boards.name,
      bgColor: boards.bgColor,
    })
    .from(boardMembers)
    .innerJoin(boards, eq(boardMembers.boardId, boards.id))
    .where(eq(boardMembers.userId, session.user.id));

  // Sidebar nav counts. Same membership-join scoping as /api/calendar and
  // /api/archive, computed here so the sidebar needs no client fetch.
  const [[dueCount], [archivedCount]] = await Promise.all([
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(cards)
      .innerJoin(columns, eq(cards.columnId, columns.id))
      .innerJoin(boardMembers, eq(boardMembers.boardId, columns.boardId))
      .where(
        and(
          eq(boardMembers.userId, session.user.id),
          eq(cards.isArchived, false),
          isNotNull(cards.dueDate),
        ),
      ),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(cards)
      .innerJoin(columns, eq(cards.columnId, columns.id))
      .innerJoin(boardMembers, eq(boardMembers.boardId, columns.boardId))
      .where(
        and(
          eq(boardMembers.userId, session.user.id),
          eq(cards.isArchived, true),
        ),
      ),
  ]);

  return (
    <div className="flex h-dvh min-h-0 w-full">
      <AppSidebar
        boards={sidebarBoards}
        counts={{
          dueDates: dueCount?.n ?? 0,
          archived: archivedCount?.n ?? 0,
        }}
        user={{ name: session.user.name, email: session.user.email }}
        isAdmin={isAdmin(session)}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
}
