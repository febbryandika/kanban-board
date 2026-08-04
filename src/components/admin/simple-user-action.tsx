"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import { adminSetBanned, adminSetRole } from "@/actions/admin";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

/**
 * A dropdown item that fires a one-field admin action (role change or ban
 * toggle) without a confirmation dialog — both are reversible in one click, so
 * a modal would be friction for no safety gain. Delete and set-password, which
 * aren't reversible, get real dialogs instead.
 */
export function SimpleUserAction({
  kind,
  userId,
  value,
  label,
  icon,
  destructive = false,
}: {
  kind: "role" | "ban";
  userId: string;
  value: string;
  label: string;
  icon: React.ReactNode;
  destructive?: boolean;
}) {
  const action = kind === "role" ? adminSetRole : adminSetBanned;
  const [state, formAction, pending] = useActionState(action, undefined);

  useEffect(() => {
    if (state?.ok) toast.success(`${label} — done`);
    else if (state && !state.ok) toast.error(state.error.message);
  }, [state, label]);

  return (
    <form action={formAction}>
      <input type="hidden" name="userId" value={userId} />
      <input
        type="hidden"
        name={kind === "role" ? "role" : "banned"}
        value={value}
      />
      <DropdownMenuItem
        variant={destructive ? "destructive" : undefined}
        disabled={pending}
        // `closeOnClick={false}` would swallow the submit; letting the menu
        // close is fine because the action is already in flight.
        render={<button type="submit" />}
      >
        {icon}
        {label}
      </DropdownMenuItem>
    </form>
  );
}
