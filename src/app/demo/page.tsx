import type { Metadata } from "next";

import { DemoBoard } from "@/components/demo/demo-board";

export const metadata: Metadata = {
  title: "Demo · Kanban Board",
  description:
    "Try the board with sample data — drag cards, set WIP limits, and draft one with AI. Nothing is saved.",
};

/**
 * Public, sessionless demo. Lives outside the `(app)` route group so no auth
 * guard applies; the board it renders talks to an in-memory backend installed
 * client-side (see `src/lib/demo/demo-api.ts`), so it never touches the
 * database and creates no account.
 */
export default function DemoPage() {
  return <DemoBoard />;
}
