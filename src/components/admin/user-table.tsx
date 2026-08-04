"use client";

import { useState } from "react";
import { KeyRound, MoreVertical, ShieldCheck, ShieldOff, Trash2, UserX } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getInitials } from "@/lib/utils";

import { DeleteUserDialog } from "./delete-user-dialog";
import { SetPasswordDialog } from "./set-password-dialog";
import { SimpleUserAction } from "./simple-user-action";
import type { AdminUserRow } from "./types";

type DialogKind = "password" | "delete" | null;

export function UserTable({
  users,
  adminCount,
}: {
  users: AdminUserRow[];
  adminCount: number;
}) {
  const [dialog, setDialog] = useState<{ kind: DialogKind; user: AdminUserRow } | null>(
    null,
  );

  return (
    <section className="flex flex-col gap-2.5">
      <h3 className="text-[11.5px] font-semibold tracking-[0.06em] text-text-3 uppercase">
        Accounts
      </h3>

      <ul className="flex flex-col gap-2">
        {users.map((u) => {
          // Demoting the last admin would leave nobody able to manage people.
          const isLastAdmin = u.role === "admin" && adminCount === 1;

          return (
            <li
              key={u.id}
              className="flex items-center gap-3 rounded-lg border bg-card px-3.5 py-3"
            >
              <span
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[11px] font-semibold text-brand"
              >
                {getInitials(u.name)}
              </span>

              <div className="flex min-w-0 flex-1 flex-col">
                <span className="flex items-center gap-2 truncate text-[13.5px] font-medium">
                  {u.name}
                  {u.isSelf && (
                    <span className="text-[11px] font-normal text-text-3">
                      (you)
                    </span>
                  )}
                </span>
                <span className="truncate font-mono text-[11.5px] text-text-3">
                  {u.email} · {u.boardCount}{" "}
                  {u.boardCount === 1 ? "board" : "boards"}
                </span>
              </div>

              {u.banned && (
                <Badge variant="destructive" title={u.banReason ?? undefined}>
                  Banned
                </Badge>
              )}
              <Badge
                variant={u.role === "admin" ? "default" : "secondary"}
                className="capitalize"
              >
                {u.role}
              </Badge>

              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Actions for ${u.name}`}
                    />
                  }
                >
                  <MoreVertical />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => setDialog({ kind: "password", user: u })}
                  >
                    <KeyRound />
                    Set password
                  </DropdownMenuItem>

                  {!u.isSelf && !isLastAdmin && (
                    <SimpleUserAction
                      kind="role"
                      userId={u.id}
                      value={u.role === "admin" ? "user" : "admin"}
                      label={
                        u.role === "admin" ? "Demote to member" : "Make admin"
                      }
                      icon={u.role === "admin" ? <ShieldOff /> : <ShieldCheck />}
                    />
                  )}

                  {!u.isSelf && (
                    <>
                      <DropdownMenuSeparator />
                      <SimpleUserAction
                        kind="ban"
                        userId={u.id}
                        value={u.banned ? "false" : "true"}
                        label={u.banned ? "Lift ban" : "Ban from signing in"}
                        icon={<UserX />}
                        destructive={!u.banned}
                      />
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => setDialog({ kind: "delete", user: u })}
                      >
                        <Trash2 />
                        Delete account
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          );
        })}
      </ul>

      {dialog?.kind === "password" && (
        <SetPasswordDialog user={dialog.user} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "delete" && (
        <DeleteUserDialog user={dialog.user} onClose={() => setDialog(null)} />
      )}
    </section>
  );
}
