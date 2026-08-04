"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LogOutIcon,
  MoreVerticalIcon,
  PencilIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { getInitials } from "@/lib/utils";
import { formatRelative } from "@/lib/relative-time";

import { RenameBoardDialog } from "./rename-board-dialog";
import { DeleteBoardDialog } from "./delete-board-dialog";
import { BoardMembersDialog } from "./board-members-dialog";
import { LeaveBoardDialog } from "./leave-board-dialog";
import type { BoardListItem, BoardMemberView, BoardStats } from "./types";

type DialogKind = "rename" | "delete" | "members" | "leave";

/** Per-column segment colours for the progress bar. */
const SEGMENT_COLORS = ["#6366f1", "#22c55e", "#a855f7", "#06b6d4"];

export function BoardCard({
  board,
  members,
  currentUserId,
  stats,
}: {
  board: BoardListItem;
  members: BoardMemberView[];
  currentUserId: string;
  stats: BoardStats;
}) {
  const [dialog, setDialog] = useState<DialogKind | null>(null);
  const isOwner = board.role === "owner";

  const total = stats.columns.reduce((n, c) => n + c.cardCount, 0);
  // "Wrapped up" = whatever is in the last column. A convention, not a status
  // field — the schema has no notion of a done column.
  const done = stats.columns.at(-1)?.cardCount ?? 0;

  return (
    <>
      <Card
        className="gap-3.5 transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-md"
      >
        <CardHeader className="gap-2.5">
          <span
            aria-hidden
            className="size-8 shrink-0 rounded-lg"
            style={{ backgroundColor: board.bgColor }}
          />
          <CardTitle className="min-w-0 truncate">
            {/* The link wraps the name only: e2e/helpers/factories.ts finds the
             * board by exact accessible name. */}
            <Link href={`/board/${board.id}`} className="hover:underline">
              {board.name}
            </Link>
            <span className="mt-0.5 block truncate font-mono text-[11.5px] font-normal text-text-3">
              {stats.columns.length}{" "}
              {stats.columns.length === 1 ? "column" : "columns"} · {total}{" "}
              {total === 1 ? "card" : "cards"}
            </span>
          </CardTitle>
          <CardAction>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Board actions"
                  />
                }
              >
                <MoreVerticalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setDialog("rename")}>
                  <PencilIcon />
                  Rename
                </DropdownMenuItem>
                {isOwner && (
                  <DropdownMenuItem onClick={() => setDialog("members")}>
                    <UsersIcon />
                    Manage members
                  </DropdownMenuItem>
                )}
                {isOwner ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => setDialog("delete")}
                    >
                      <Trash2Icon />
                      Delete
                    </DropdownMenuItem>
                  </>
                ) : (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => setDialog("leave")}
                    >
                      <LogOutIcon />
                      Leave board
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1.5">
            <div
              aria-hidden
              className="flex h-1.5 overflow-hidden rounded-full bg-surface-3"
            >
              {total > 0 &&
                stats.columns.map((c, i) => (
                  <span
                    key={c.id}
                    style={{
                      width: `${(c.cardCount / total) * 100}%`,
                      backgroundColor:
                        SEGMENT_COLORS[i % SEGMENT_COLORS.length],
                    }}
                  />
                ))}
            </div>
            <span className="text-[11.5px] text-muted-foreground">
              {total > 0
                ? `${done} of ${total} wrapped up`
                : "Nothing on it yet"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center pl-1.5">
              {members.slice(0, 4).map((m) => (
                <span
                  key={m.userId}
                  title={`${m.name}${m.userId === currentUserId ? " (you)" : ""}`}
                  className="-ml-1.5 flex size-6 items-center justify-center rounded-full border-2 border-card bg-brand-soft text-[9px] font-semibold text-brand"
                >
                  {getInitials(m.name)}
                </span>
              ))}
              {members.length > 4 && (
                <span className="-ml-1.5 flex size-6 items-center justify-center rounded-full border-2 border-card bg-surface-3 font-mono text-[9px] font-semibold text-muted-foreground">
                  +{members.length - 4}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="capitalize">
                {board.role}
              </Badge>
              <span className="text-[11.5px] whitespace-nowrap text-text-3">
                {formatRelative(stats.updatedAt)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {dialog === "rename" && (
        <RenameBoardDialog
          boardId={board.id}
          currentName={board.name}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "delete" && (
        <DeleteBoardDialog
          boardId={board.id}
          boardName={board.name}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "members" && (
        <BoardMembersDialog
          boardId={board.id}
          boardName={board.name}
          members={members}
          currentUserId={currentUserId}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "leave" && (
        <LeaveBoardDialog
          boardId={board.id}
          boardName={board.name}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
