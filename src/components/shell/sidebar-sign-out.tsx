"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";

import { signOut } from "@/lib/auth-client";

/**
 * Icon-only sign-out for the sidebar footer. Keeps the accessible name
 * "Sign out" — `e2e/helpers/factories.ts` finds it by role+name, and this is
 * now the app's only sign-out control.
 */
export function SidebarSignOut() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    setPending(true);
    await signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      title="Sign out"
      aria-label="Sign out"
      disabled={pending}
      onClick={handleSignOut}
      className="flex size-[26px] shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-3 hover:text-destructive disabled:opacity-50"
    >
      <LogOut className="size-3.5" />
    </button>
  );
}
