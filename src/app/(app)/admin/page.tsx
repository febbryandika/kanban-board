import { redirect } from "next/navigation";
import { asc, count, eq } from "drizzle-orm";

import { db } from "@/db";
import { boardMembers, user } from "@/db/schema";
import { getSession, isAdmin } from "@/lib/auth";
import { CreateUserForm } from "@/components/admin/create-user-form";
import { UserTable } from "@/components/admin/user-table";
import type { AdminUserRow } from "@/components/admin/types";

/**
 * Admin-only user management.
 *
 * The `(app)` layout already guarantees a session; this adds the role check.
 * A non-admin is redirected rather than shown a 403 — the page's existence
 * isn't a secret worth protecting, and a redirect is less confusing than an
 * error. Every mutation re-checks `requireAdmin()` server-side regardless, so
 * this guard is UX, not the security boundary.
 */
export default async function AdminPage() {
  const session = await getSession();
  if (!isAdmin(session)) redirect("/boards");

  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      banned: user.banned,
      banReason: user.banReason,
      createdAt: user.createdAt,
      boardCount: count(boardMembers.boardId),
    })
    .from(user)
    .leftJoin(boardMembers, eq(boardMembers.userId, user.id))
    .groupBy(
      user.id,
      user.name,
      user.email,
      user.role,
      user.banned,
      user.banReason,
      user.createdAt,
    )
    .orderBy(asc(user.createdAt));

  const users: AdminUserRow[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role === "admin" ? "admin" : "user",
    banned: Boolean(r.banned),
    banReason: r.banReason,
    createdAt: r.createdAt.toISOString(),
    boardCount: Number(r.boardCount),
    isSelf: r.id === session!.user.id,
  }));

  const adminCount = users.filter((u) => u.role === "admin").length;

  return (
    <>
      <header className="flex min-h-[57px] shrink-0 items-center gap-2.5 border-b bg-card px-[18px] py-3">
        <h1 className="text-[15px] font-semibold tracking-[-0.015em]">People</h1>
        <span className="font-mono text-[11.5px] text-text-3">
          {users.length} {users.length === 1 ? "account" : "accounts"}
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-[860px] flex-1 flex-col gap-6 overflow-y-auto px-6 pt-6 pb-10">
        <div className="flex flex-col gap-1">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em]">
            Manage access
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Public sign-up is closed — accounts exist only because you create
            them here.
          </p>
        </div>

        <CreateUserForm />
        <UserTable users={users} adminCount={adminCount} />
      </main>
    </>
  );
}
