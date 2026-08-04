"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { getInitials } from "@/lib/utils";
import { useIsDemo } from "@/lib/demo/demo-context";
import { BoardMembersDialog } from "@/components/boards/board-members-dialog";
import type { BoardMemberInfo } from "@/types/board";

/** How many avatars to show before collapsing the rest into a "+N" chip. */
const VISIBLE = 3;

/**
 * Overlapping member avatars in the board header, ending in a "+" that opens the
 * existing invite dialog. Previously the dialog was only reachable from the
 * boards list; the board itself is where you actually notice you need to share it.
 */
export function BoardMemberStack({
  boardId,
  boardName,
  members,
  currentUserId,
}: {
  boardId: string;
  boardName: string;
  members: BoardMemberInfo[];
  currentUserId: string;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  // Inviting goes through a Server Action, which the demo can't intercept, so
  // the "+" is hidden there rather than left to fail.
  const isDemo = useIsDemo();

  const shown = members.slice(0, VISIBLE);
  const overflow = members.length - shown.length;

  return (
    <>
      <div className="flex items-center pl-[7px]">
        {shown.map((m) => (
          <span
            key={m.userId}
            title={`${m.name}${m.userId === currentUserId ? " (you)" : ""}`}
            className="-ml-[7px] flex size-[27px] items-center justify-center rounded-full border-2 border-card bg-brand-soft text-[10px] font-semibold text-brand"
          >
            {getInitials(m.name)}
          </span>
        ))}
        {overflow > 0 && (
          <span
            title={members
              .slice(VISIBLE)
              .map((m) => m.name)
              .join(", ")}
            className="-ml-[7px] flex size-[27px] items-center justify-center rounded-full border-2 border-card bg-surface-3 font-mono text-[10px] font-semibold text-muted-foreground"
          >
            +{overflow}
          </span>
        )}
        {!isDemo && (
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          title="Invite people"
          aria-label="Invite people"
          className="-ml-[7px] flex size-[27px] items-center justify-center rounded-full border-2 border-card bg-surface-3 text-muted-foreground transition-colors hover:bg-brand-soft hover:text-brand"
        >
          <Plus className="size-[13px]" />
        </button>
        )}
      </div>

      {dialogOpen && (
        <BoardMembersDialog
          boardId={boardId}
          boardName={boardName}
          members={members.map((m) => ({
            userId: m.userId,
            name: m.name,
            email: m.email,
            role: m.role,
          }))}
          currentUserId={currentUserId}
          onClose={() => setDialogOpen(false)}
        />
      )}
    </>
  );
}
