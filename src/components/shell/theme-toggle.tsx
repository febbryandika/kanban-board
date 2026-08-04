"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

/**
 * Sidebar-footer theme switch.
 *
 * Both icons are always rendered and the `dark:` variant picks one, rather than
 * the usual `mounted` state + effect: the theme class lives on <html>, so CSS
 * already knows the answer at first paint. That means no hydration mismatch and
 * no icon flash. `resolvedTheme` is only read inside the click handler, where it
 * is always defined.
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      title="Toggle theme"
      aria-label="Toggle theme"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="flex size-[26px] shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-3 hover:text-foreground"
    >
      <Moon className="size-3.5 dark:hidden" />
      <Sun className="hidden size-3.5 dark:block" />
    </button>
  );
}
