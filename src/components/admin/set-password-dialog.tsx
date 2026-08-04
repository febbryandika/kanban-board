"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { adminSetPassword } from "@/actions/admin";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/boards/submit-button";

import type { AdminUserRow } from "./types";

export function SetPasswordDialog({
  user,
  onClose,
}: {
  user: AdminUserRow;
  onClose: () => void;
}) {
  const [state, formAction] = useActionState(adminSetPassword, undefined);
  const [password, setPassword] = useState("");
  const passwordId = useId();

  useEffect(() => {
    if (state?.ok) {
      toast.success(`Password updated for ${user.name}`);
      onClose();
    }
  }, [state, onClose, user.name]);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Set a new password</DialogTitle>
          <DialogDescription>
            Replaces {user.name}&apos;s password immediately. Their existing
            sessions stay signed in, so tell them to sign out if the account may
            be compromised.
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="flex flex-col gap-3" autoComplete="off">
          <input type="hidden" name="userId" value={user.id} />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={passwordId}>New password</Label>
            <Input
              id={passwordId}
              name="password"
              type="text"
              required
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="off"
              className="font-mono text-[13px]"
            />
          </div>

          {state && !state.ok && (
            <p role="alert" className="text-[13px] text-destructive">
              {state.error.message}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <SubmitButton pendingLabel="Saving…">Set password</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
