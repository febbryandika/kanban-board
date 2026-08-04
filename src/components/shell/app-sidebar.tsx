"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Archive as ArchiveIcon,
  CalendarDays,
  LayoutGrid,
  Plus,
  SquareKanban,
  Users,
} from "lucide-react";

import { cn, getInitials } from "@/lib/utils";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { SidebarSignOut } from "@/components/shell/sidebar-sign-out";

export type SidebarBoard = { id: string; name: string; bgColor: string };

type NavItem = {
  href: string;
  label: string;
  icon: React.ReactNode;
  count?: number;
  /** Active when the path matches exactly, or starts with `href` + "/". */
  match: (pathname: string) => boolean;
};

export function AppSidebar({
  boards,
  counts,
  user,
  isAdmin = false,
}: {
  boards: SidebarBoard[];
  /** Computed server-side in the (app) layout — no extra client fetch. */
  counts: { dueDates: number; archived: number };
  user: { name: string; email: string };
  /** Shows the People entry. The /admin page re-checks the role server-side,
   * so hiding this is presentation only, not the access control. */
  isAdmin?: boolean;
}) {
  const pathname = usePathname();

  const nav: NavItem[] = [
    {
      href: "/boards",
      label: "All boards",
      icon: <LayoutGrid className="size-[15px]" />,
      count: boards.length,
      match: (p) => p === "/boards",
    },
    {
      href: "/calendar",
      label: "Due dates",
      icon: <CalendarDays className="size-[15px]" />,
      count: counts.dueDates,
      match: (p) => p === "/calendar",
    },
    {
      href: "/archive",
      label: "Archive",
      icon: <ArchiveIcon className="size-[15px]" />,
      count: counts.archived,
      match: (p) => p === "/archive",
    },
    ...(isAdmin
      ? [
          {
            href: "/admin",
            label: "People",
            icon: <Users className="size-[15px]" />,
            match: (p: string) => p === "/admin",
          },
        ]
      : []),
  ];

  const workspace = `${user.name.split(" ")[0]}'s workspace`;

  return (
    <aside className="flex w-[246px] shrink-0 flex-col gap-0.5 border-r bg-card px-3 py-3.5">
      <div className="flex items-center gap-2.5 px-2 pt-1.5 pb-3.5">
        <div className="flex size-[27px] shrink-0 items-center justify-center rounded-lg bg-brand text-brand-foreground">
          <SquareKanban className="size-[15px]" />
        </div>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-[13.5px] leading-tight font-semibold tracking-tight">
            Kanban Board
          </span>
          <span className="truncate text-[11px] text-text-3">{workspace}</span>
        </div>
      </div>

      <nav className="flex flex-col gap-0.5">
        {nav.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-[33px] items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors",
                active
                  ? "bg-brand-soft font-medium text-brand"
                  : "text-muted-foreground hover:bg-secondary",
              )}
            >
              <span className="flex w-4 items-center justify-center">
                {item.icon}
              </span>
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.count ? (
                <span className="font-mono text-[11px] text-text-3">
                  {item.count}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="mx-1.5 my-3 h-px bg-border" />

      <div className="flex items-center justify-between px-2 pt-0.5 pb-2">
        {/* Deliberately a span, not a heading: `login.spec.ts` asserts
         * getByRole("heading", { name: "Boards" }) and would match twice. */}
        <span className="text-[11px] font-semibold tracking-[0.06em] text-text-3 uppercase">
          Boards
        </span>
        <Link
          href="/boards/new"
          aria-label="Add board"
          title="Add board"
          className="flex size-5 items-center justify-center rounded-sm text-text-3 transition-colors hover:bg-secondary hover:text-foreground"
        >
          <Plus className="size-[13px]" />
        </Link>
      </div>

      <div className="flex min-h-0 flex-col gap-px overflow-y-auto">
        {boards.map((b) => {
          const active = pathname === `/board/${b.id}`;
          return (
            <Link
              key={b.id}
              href={`/board/${b.id}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors",
                active
                  ? "bg-secondary font-medium text-foreground"
                  : "text-muted-foreground hover:bg-secondary",
              )}
            >
              <span
                aria-hidden
                className="size-[9px] shrink-0 rounded-[3px]"
                style={{ backgroundColor: b.bgColor }}
              />
              <span className="min-w-0 flex-1 truncate">{b.name}</span>
            </Link>
          );
        })}
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-2.5 rounded-lg bg-secondary p-2">
        <span
          aria-hidden
          className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-brand-soft text-[10.5px] font-semibold text-brand"
        >
          {getInitials(user.name)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[12.5px] font-medium">
            {user.name}
          </span>
          <span className="truncate text-[10.5px] text-text-3">
            {user.email}
          </span>
        </div>
        <ThemeToggle />
        <SidebarSignOut />
      </div>
    </aside>
  );
}
