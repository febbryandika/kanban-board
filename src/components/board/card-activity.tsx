"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useCardActivity } from "@/hooks/useCardActivity";
import type { CardActivityEntry } from "@/types/board";

/** Dot colour per event family — created/restored read as positive, removals as
 * destructive, moves as brand, everything else neutral. */
const DOT_CLASS: Record<CardActivityEntry["type"], string> = {
  created: "bg-ok",
  unarchived: "bg-ok",
  moved: "bg-brand",
  renamed: "bg-brand",
  assigned: "bg-brand",
  due_set: "bg-warn",
  label_added: "bg-brand",
  archived: "bg-destructive",
  label_removed: "bg-destructive",
  unassigned: "bg-muted-foreground",
  due_cleared: "bg-muted-foreground",
};

/** Human phrasing for each event, reading as "<Who> <what>". */
function describe(entry: CardActivityEntry): string {
  const meta = entry.meta ?? {};
  switch (entry.type) {
    case "created":
      return meta.column ? `created this card in ${meta.column}` : "created this card";
    case "moved":
      return meta.from && meta.to
        ? `moved this from ${meta.from} to ${meta.to}`
        : "moved this card";
    case "renamed":
      return meta.to ? `renamed this to “${meta.to}”` : "renamed this card";
    case "archived":
      return "archived this card";
    case "unarchived":
      return "restored this card";
    case "label_added":
      return meta.label ? `added the ${meta.label} label` : "added a label";
    case "label_removed":
      return meta.label ? `removed the ${meta.label} label` : "removed a label";
    case "assigned":
      return "changed the assignee";
    case "unassigned":
      return "cleared the assignee";
    case "due_set":
      return meta.dueDate
        ? `set the due date to ${new Date(meta.dueDate).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
        : "set the due date";
    case "due_cleared":
      return "cleared the due date";
  }
}

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Card activity timeline. Fetched when the modal opens, newest first. */
export function CardActivity({ cardId }: { cardId: string }) {
  const { data, isPending, isError } = useCardActivity(cardId);

  return (
    <section className="flex flex-col gap-2.5">
      <SectionHeading>Activity</SectionHeading>

      {isPending && (
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="size-[7px] shrink-0 rounded-full" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-2.5 w-24" />
              </div>
            </div>
          ))}
        </div>
      )}

      {isError && (
        <p className="text-[12.5px] text-muted-foreground">
          Couldn&apos;t load activity for this card.
        </p>
      )}

      {data && data.length === 0 && (
        <p className="text-[12.5px] text-muted-foreground">
          Nothing has happened to this card yet.
        </p>
      )}

      {data && data.length > 0 && (
        <ol className="flex flex-col">
          {data.map((entry, i) => (
            <li key={entry.id} className="flex gap-3">
              <div
                aria-hidden
                className="flex w-3.5 shrink-0 flex-col items-center"
              >
                <span
                  className={`mt-1.5 size-[7px] rounded-full ${DOT_CLASS[entry.type]}`}
                />
                {i < data.length - 1 && (
                  <span className="w-px flex-1 bg-border" />
                )}
              </div>
              <div className="flex flex-1 flex-col gap-0.5 pb-3">
                <span className="text-[12.5px] leading-snug">
                  <strong className="font-semibold">{entry.actorName}</strong>{" "}
                  {describe(entry)}
                </span>
                <span className="font-mono text-[11px] text-text-3">
                  {formatWhen(entry.createdAt)}
                </span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[11.5px] font-semibold tracking-[0.06em] text-text-3 uppercase">
      {children}
    </h3>
  );
}
