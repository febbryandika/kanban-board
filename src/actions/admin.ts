"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { boardMembers, user } from "@/db/schema";
import { auth, requireAdmin } from "@/lib/auth";
import { ok, fail, runAction, type ActionResult } from "@/lib/action-result";
import {
  adminBanSchema,
  adminCreateUserSchema,
  adminSetPasswordSchema,
  adminSetRoleSchema,
  adminUserIdSchema,
} from "@/lib/validations";

/**
 * Admin user management, built on Better Auth's `admin` plugin.
 *
 * Every action calls `requireAdmin()` first — the plugin's own endpoints also
 * check the role, but these run as Server Actions, which are directly
 * addressable POST endpoints. Gating here means a non-admin can't invoke them
 * even if the UI is never rendered for them.
 *
 * Several actions refuse to act on the caller's own account. That isn't
 * politeness: demoting, banning or deleting yourself as the only admin locks
 * everyone out of user management permanently, with no recovery path short of
 * hand-editing the database.
 */

/** Forward the caller's cookies so the plugin sees the admin's session. */
async function authHeaders() {
  return { headers: await headers() };
}

export async function adminCreateUser(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  return runAction("admin.createUser", async () => {
    await requireAdmin();

    const parsed = adminCreateUserSchema.safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
      role: formData.get("role") ?? undefined,
    });
    if (!parsed.success) {
      return fail(
        "VALIDATION",
        parsed.error.issues[0]?.message ?? "Invalid input",
      );
    }

    const [existing] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, parsed.data.email))
      .limit(1);
    if (existing) {
      return fail("EMAIL_TAKEN", "Someone already uses that email");
    }

    // Goes through /admin/create-user, which is a different endpoint from
    // /sign-up/email — so this keeps working while public signup is closed.
    await auth.api.createUser({
      ...(await authHeaders()),
      body: {
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        role: parsed.data.role,
      },
    });

    revalidatePath("/admin");
    return ok(undefined);
  });
}

export async function adminSetPassword(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  return runAction("admin.setPassword", async () => {
    await requireAdmin();

    const parsed = adminSetPasswordSchema.safeParse({
      userId: formData.get("userId"),
      password: formData.get("password"),
    });
    if (!parsed.success) {
      return fail(
        "VALIDATION",
        parsed.error.issues[0]?.message ?? "Invalid input",
      );
    }

    await auth.api.setUserPassword({
      ...(await authHeaders()),
      body: {
        userId: parsed.data.userId,
        newPassword: parsed.data.password,
      },
    });

    revalidatePath("/admin");
    return ok(undefined);
  });
}

export async function adminSetRole(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  return runAction("admin.setRole", async () => {
    const session = await requireAdmin();

    const parsed = adminSetRoleSchema.safeParse({
      userId: formData.get("userId"),
      role: formData.get("role"),
    });
    if (!parsed.success) {
      return fail(
        "VALIDATION",
        parsed.error.issues[0]?.message ?? "Invalid input",
      );
    }

    if (parsed.data.userId === session.user.id) {
      return fail(
        "CANNOT_DEMOTE_SELF",
        "You can't change your own role — ask another admin",
      );
    }

    await auth.api.setRole({
      ...(await authHeaders()),
      body: { userId: parsed.data.userId, role: parsed.data.role },
    });

    revalidatePath("/admin");
    return ok(undefined);
  });
}

export async function adminSetBanned(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  return runAction("admin.setBanned", async () => {
    const session = await requireAdmin();

    const parsed = adminBanSchema.safeParse({
      userId: formData.get("userId"),
      banned: formData.get("banned") === "true",
      reason: formData.get("reason") || undefined,
    });
    if (!parsed.success) {
      return fail(
        "VALIDATION",
        parsed.error.issues[0]?.message ?? "Invalid input",
      );
    }

    if (parsed.data.userId === session.user.id) {
      return fail("CANNOT_BAN_SELF", "You can't ban yourself");
    }

    if (parsed.data.banned) {
      await auth.api.banUser({
        ...(await authHeaders()),
        body: {
          userId: parsed.data.userId,
          banReason: parsed.data.reason,
        },
      });
    } else {
      await auth.api.unbanUser({
        ...(await authHeaders()),
        body: { userId: parsed.data.userId },
      });
    }

    revalidatePath("/admin");
    return ok(undefined);
  });
}

export async function adminDeleteUser(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  return runAction("admin.deleteUser", async () => {
    const session = await requireAdmin();

    const parsed = adminUserIdSchema.safeParse({
      userId: formData.get("userId"),
    });
    if (!parsed.success) {
      return fail(
        "VALIDATION",
        parsed.error.issues[0]?.message ?? "Invalid input",
      );
    }

    if (parsed.data.userId === session.user.id) {
      return fail("CANNOT_DELETE_SELF", "You can't delete your own account");
    }

    // `board_members.user_id` references the Better Auth user table at the
    // application layer only (SPEC §4 — no DB FK), so nothing cascades. Drop the
    // memberships first, or the deleted user lingers as a phantom member and
    // their boards keep counting them.
    await db
      .delete(boardMembers)
      .where(eq(boardMembers.userId, parsed.data.userId));

    await auth.api.removeUser({
      ...(await authHeaders()),
      body: { userId: parsed.data.userId },
    });

    revalidatePath("/admin");
    revalidatePath("/boards");
    return ok(undefined);
  });
}
