import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { boardMembers } from "@/db/schema";
import { env } from "@/lib/env";
import { logger, serializeError } from "@/lib/logger";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg" }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  /**
   * Close public self-service registration unless ALLOW_PUBLIC_SIGNUP is on.
   *
   * This gates only `/sign-up/email`. The admin plugin creates accounts through
   * `/admin/create-user`, a different endpoint, so an admin can still add people
   * while the public route is shut. Enforced here rather than by hiding the
   * signup page, because the page is just a form — the endpoint is the actual
   * door, and it is reachable with curl.
   */
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email" && !env.ALLOW_PUBLIC_SIGNUP) {
        throw new APIError("FORBIDDEN", {
          code: "SIGNUP_DISABLED",
          message: "Public sign-up is disabled. Ask an admin for an account.",
        });
      }
    }),
  },
  // Rate limit auth endpoints (SPEC §8). Database storage keeps counters
  // consistent across serverless instances (reuses Neon — no external infra).
  // Stricter custom rules guard the credential endpoints against brute force.
  rateLimit: {
    enabled: true,
    storage: "database",
    modelName: "rateLimit",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 3600, max: 10 },
    },
  },
  plugins: [
    // Adds role/ban fields and the admin API (createUser, listUsers, setRole,
    // setUserPassword, banUser, removeUser) that /admin is built on.
    admin({ defaultRole: "user", adminRoles: ["admin"] }),
    // Must be LAST so it can persist Set-Cookie headers in the Next.js server
    // context (Server Actions / Route Handlers).
    nextCookies(),
  ],
});

/** True when the session user holds the admin role. */
export function isAdmin(session: Session | null): boolean {
  return session?.user?.role === "admin";
}

/**
 * Require the current user to be an admin. Throws 401 when signed out and 403
 * otherwise — deliberately the same shape as `requireMember`, so admin routes
 * and board routes fail identically.
 */
export async function requireAdmin() {
  const session = await requireSession();
  if (session.user.role !== "admin") {
    throw new AuthError("FORBIDDEN", "Admins only", 403);
  }
  return session;
}

export type Session = typeof auth.$Infer.Session;

/** Structured auth/authorization failure carrying an HTTP status + error code. */
export class AuthError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

/** Read the current session from request headers. Returns null when signed out. */
export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** Require an authenticated session or throw a 401 AuthError. */
export async function requireSession() {
  const session = await getSession();
  if (!session) {
    throw new AuthError("UNAUTHORIZED", "Authentication required", 401);
  }
  return session;
}

/**
 * Require the current user to be a member of `boardId`.
 * Throws 401 when signed out, 403 when not a member.
 * Returns the session and the membership row (with `role`) so callers can
 * perform owner-only checks without a second query.
 */
export async function requireMember(boardId: string) {
  const session = await requireSession();
  const [membership] = await db
    .select()
    .from(boardMembers)
    .where(
      and(
        eq(boardMembers.boardId, boardId),
        eq(boardMembers.userId, session.user.id),
      ),
    )
    .limit(1);

  if (!membership) {
    throw new AuthError("FORBIDDEN", "You are not a member of this board", 403);
  }

  return { session, membership };
}

/**
 * Require the current user to be the OWNER of `boardId`.
 * Throws 401 when signed out, 403 when not the owner.
 */
export async function requireOwner(boardId: string) {
  const result = await requireMember(boardId);
  if (result.membership.role !== "owner") {
    throw new AuthError("FORBIDDEN", "Only the board owner can do this", 403);
  }
  return result;
}

/** Map an error to the standard `{ error: { code, message } }` JSON response. */
export function errorResponse(error: unknown, context?: Record<string, unknown>) {
  if (error instanceof AuthError) {
    // Expected 4xx (auth/authorization/validation) — debug only, no error noise.
    logger.debug("api.auth_error", { ...context, code: error.code, status: error.status });
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status },
    );
  }
  logger.error("api.unhandled", { ...context, error: serializeError(error) });
  return NextResponse.json(
    { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
    { status: 500 },
  );
}
