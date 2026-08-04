"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import { adminDeleteUser } from "@/actions/admin";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SubmitButton } from "@/components/boards/submit-button";

import type { AdminUserRow } from "./types";

export function DeleteUserDialog({
  user,
  onClose,
}: {
  user: AdminUserRow;
  onClose: () => void;
}) {
  const [state, formAction] = useActionState(adminDeleteUser, undefined);

  useEffect(() => {
    if (state?.ok) {
      toast.success(`Deleted ${user.name}`);
      onClose();
    } else if (state && !state.ok) {
      toast.error(state.error.message);
    }
  }, [state, onClose, user.name]);

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {user.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes the account and their membership of{" "}
            {user.boardCount} {user.boardCount === 1 ? "board" : "boards"}.
            Boards they own stay, and their cards and comments stay — comments
            will show them as a former member. This can&apos;t be undone; ban
            them instead if you only want to revoke access.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form action={formAction}>
          <input type="hidden" name="userId" value={user.id} />
          <AlertDialogFooter>
            <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
            <SubmitButton variant="destructive" pendingLabel="Deleting…">
              Delete account
            </SubmitButton>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
