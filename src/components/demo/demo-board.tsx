"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { RotateCcw, SquareKanban } from "lucide-react";

import { Button } from "@/components/ui/button";
import { KanbanBoard } from "@/components/board/kanban-board";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { DEMO_BOARD_ID } from "@/lib/demo/demo-data";
import { installDemoApi } from "@/lib/demo/demo-api";
import { DemoProvider } from "@/lib/demo/demo-context";

/**
 * The real board, running against an in-memory backend.
 *
 * The interceptor is installed in a `useState` initializer rather than an
 * effect: child effects run before parent ones, so `useBoard`'s query would
 * otherwise fire against the real API — 401 for a logged-out visitor — before
 * an effect here could patch `fetch`. The initializer runs during this
 * component's render, ahead of any child mounting.
 */
export function DemoBoard() {
  const [initialTeardown] = useState(() =>
    typeof window === "undefined" ? () => {} : installDemoApi(),
  );
  // Held in a ref because each reset installs a *new* store with a new
  // teardown; the value captured at first render goes stale immediately.
  const teardownRef = useRef(initialTeardown);
  // Remount key: "Reset demo" throws away the board and installs a fresh store.
  const [generation, setGeneration] = useState(0);
  const queryClient = useQueryClient();

  useEffect(() => () => teardownRef.current(), []);

  function reset() {
    teardownRef.current();
    teardownRef.current = installDemoApi();
    // Remounting alone isn't enough: TanStack Query would serve the previous
    // board (including anything just added) from cache while the refetch runs,
    // so the reset would appear not to have happened.
    queryClient.clear();
    setGeneration((g) => g + 1);
  }

  return (
    <DemoProvider>
      <div className="flex h-dvh min-h-0 flex-col">
        <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b bg-brand-soft px-4 py-2.5">
          <Link href="/" className="flex items-center gap-2 text-brand">
            <span className="flex size-6 items-center justify-center rounded-md bg-brand text-brand-foreground">
              <SquareKanban className="size-3.5" />
            </span>
            <span className="text-[13.5px] font-semibold">Kanban Board</span>
          </Link>

          <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold text-brand-foreground">
            Demo
          </span>

          <p className="text-[12.5px] text-brand">
            Play with everything — nothing is saved, and a reload starts over.
          </p>

          <div className="flex-1" />

          <button
            type="button"
            onClick={reset}
            className="flex h-8 items-center gap-1.5 rounded-md border border-brand/30 px-2.5 text-[12.5px] font-medium text-brand transition-colors hover:bg-brand/10"
          >
            <RotateCcw className="size-3.5" />
            Reset demo
          </button>
          <ThemeToggle />
          <Button size="sm" nativeButton={false} render={<Link href="/login" />}>
            Sign in
          </Button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          <KanbanBoard key={generation} boardId={DEMO_BOARD_ID} />
        </div>
      </div>
    </DemoProvider>
  );
}
