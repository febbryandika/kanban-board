import Link from "next/link";
import {
  Archive,
  ArrowRight,
  BarChart3,
  CalendarDays,
  MoveRight,
  Search,
  Sparkles,
  SquareKanban,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/shell/theme-toggle";

import { BoardPreview } from "./board-preview";

/**
 * Public landing page at `/`, for logged-out visitors only (the route
 * redirects a signed-in user to /boards).
 *
 * Every claim here maps to something the app actually does. The reference
 * design's pricing tiers, "4,200 builders" social proof and email-capture field
 * were dropped on purpose: this app has no billing, no such user base, and no
 * email provider, so shipping them would have put false statements on a public
 * URL. Registration is invite-only, so every call to action points at /login
 * rather than a sign-up flow that would reject the visitor.
 */

const FEATURES = [
  {
    icon: MoveRight,
    tone: "brand",
    title: "Drag that feels instant",
    body: "Cards move the moment you drop them. Order is stored fractionally, so a drag writes a single row — never a renumber of everything below it.",
  },
  {
    icon: Sparkles,
    tone: "brand",
    title: "AI that drafts, never decides",
    body: "Type a rough idea and get a title, a description and acceptance criteria. Nothing is saved until you have read it and pressed add.",
  },
  {
    icon: BarChart3,
    tone: "warn",
    title: "WIP limits that speak up",
    body: "Set a ceiling per column. Go over it and the count turns amber with a warning, instead of quietly letting you overcommit.",
  },
  {
    icon: Search,
    tone: "ok",
    title: "Filters, not folders",
    body: "Search every card, then narrow by label or assignee. The board never has to be reorganised to stay findable.",
  },
  {
    icon: Archive,
    tone: "danger",
    title: "Archive, not delete",
    body: "Archived cards keep their column and come back with one click. Nothing you wrote disappears for good.",
  },
  {
    icon: CalendarDays,
    tone: "ok",
    title: "Due dates on a calendar",
    body: "Every dated card across every board on one month view, coloured by how late it is. The overdue ones are hard to miss.",
  },
] as const;

const TONE_CLASS: Record<string, string> = {
  brand: "bg-brand-soft text-brand",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-destructive",
};

const STEPS = [
  {
    step: "Step one",
    title: "Name three stages",
    body: "Ideas, Doing, Shipped is enough to start. Rename a column later by double-clicking it.",
    rule: "bg-brand",
  },
  {
    step: "Step two",
    title: "Dump the ideas in",
    body: "Type a rough thought and hit Generate — the AI shapes it into a card with criteria you can argue with.",
    rule: "bg-ok",
  },
  {
    step: "Step three",
    title: "Move one thing a day",
    body: "WIP limits keep the middle column honest, and the calendar tells you what is slipping.",
    rule: "bg-warn",
  },
] as const;

function Logo({ size = "md" }: { size?: "sm" | "md" }) {
  const box = size === "sm" ? "size-[26px]" : "size-9";
  const icon = size === "sm" ? "size-3.5" : "size-5";
  return (
    <span className="flex items-center gap-2.5">
      <span
        className={`flex ${box} shrink-0 items-center justify-center rounded-lg bg-brand text-brand-foreground`}
      >
        <SquareKanban className={icon} />
      </span>
      <span
        className={
          size === "sm"
            ? "text-[15px] font-bold tracking-tight"
            : "text-[19px] font-bold tracking-tight"
        }
      >
        Kanban Board
      </span>
    </span>
  );
}

export function Landing() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b bg-card">
        <div className="mx-auto flex w-full max-w-[1120px] items-center gap-6 px-6 py-4">
          <Logo />
          <nav className="ml-2 hidden items-center gap-6 sm:flex">
            <a
              href="#features"
              className="text-[13.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Features
            </a>
            <a
              href="#how"
              className="text-[13.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              How it works
            </a>
          </nav>
          <div className="flex-1" />
          <ThemeToggle />
          <Button nativeButton={false} render={<Link href="/login" />}>
            Sign in
          </Button>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-[1120px] items-center gap-12 px-6 py-16 lg:grid-cols-[1.05fr_1fr]">
          <div className="flex flex-col gap-6">
            <span className="inline-flex self-start items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-[12px] font-semibold text-brand">
              <Sparkles className="size-3" />
              Now with AI card drafting
            </span>
            <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.08] font-bold tracking-[-0.02em] text-pretty">
              A board that keeps your side project honest.
            </h1>
            <p className="max-w-[46ch] text-[18px] leading-relaxed text-pretty text-muted-foreground">
              A fast, quiet kanban board for the work you actually do. Drag a
              card, set a WIP limit, and let the AI turn a half-formed idea into
              something you can ship.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href="/demo" />}
              >
                Try the demo
                <ArrowRight className="size-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                nativeButton={false}
                render={<a href="#how" />}
              >
                See how it works
              </Button>
            </div>
            <p className="text-[13px] text-muted-foreground">
              No account needed to look around. Nothing in the demo is saved —
              real accounts are created by an administrator.
            </p>
          </div>

          <BoardPreview />
        </section>

        {/* Features */}
        <section id="features" className="border-t bg-card">
          <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-10 px-6 py-16">
            <div className="flex max-w-[52ch] flex-col gap-3">
              <h2 className="text-[clamp(1.5rem,3vw,1.875rem)] leading-tight font-bold tracking-[-0.01em]">
                Everything a small team needs. Nothing it doesn&apos;t.
              </h2>
              <p className="text-[16px] leading-relaxed text-muted-foreground">
                No automation builder, no seat minimums, no dashboard you have
                to configure before it is useful.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => {
                const Icon = f.icon;
                return (
                  <div
                    key={f.title}
                    className="flex flex-col gap-3 rounded-xl border bg-background p-5"
                  >
                    <span
                      className={`flex size-9 items-center justify-center rounded-lg ${TONE_CLASS[f.tone]}`}
                    >
                      <Icon className="size-[18px]" />
                    </span>
                    <span className="text-[16px] font-semibold">{f.title}</span>
                    <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                      {f.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how"
          className="mx-auto flex w-full max-w-[1120px] flex-col gap-10 px-6 py-16"
        >
          <h2 className="max-w-[40ch] text-[clamp(1.5rem,3vw,1.875rem)] leading-tight font-bold tracking-[-0.01em]">
            From a vague idea to a card you can drag, in three steps.
          </h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.step} className="flex flex-col gap-3">
                <span className={`h-0.5 w-full rounded-full ${s.rule}`} />
                <span className="pt-1 text-[12px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                  {s.step}
                </span>
                <span className="text-[18px] font-semibold tracking-[-0.01em]">
                  {s.title}
                </span>
                <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                  {s.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Closing CTA */}
        <section className="mx-auto w-full max-w-[1120px] px-6 pb-16">
          <div className="flex flex-col items-center gap-5 rounded-2xl border bg-card p-12 text-center">
            <h2 className="max-w-[32ch] text-[clamp(1.5rem,3vw,1.875rem)] leading-tight font-bold tracking-[-0.01em]">
              Your side project deserves one honest board.
            </h2>
            <p className="max-w-[48ch] text-[16px] leading-relaxed text-muted-foreground">
              Take it for a spin with sample data — no account, nothing saved.
              When you want to keep your work, ask the administrator for an
              account.
            </p>
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/demo" />}
            >
              Try the demo
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t bg-card">
        <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center gap-x-6 gap-y-3 px-6 py-8">
          <Logo size="sm" />
          <span className="text-[13px] text-muted-foreground">
            A small tool for small teams.
          </span>
          <div className="flex-1" />
          <div className="flex gap-5">
            <a
              href="#features"
              className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
            >
              Features
            </a>
            <a
              href="#how"
              className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
            >
              How it works
            </a>
            <Link
              href="/demo"
              className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
            >
              Demo
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
