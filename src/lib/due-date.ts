/** Due-date presentation, shared by the card face, the modal, and the calendar.
 * Kept out of the components so "late" means the same thing everywhere. */

export type DueTone = "late" | "soon" | "calm";

export type DueInfo = {
  tone: DueTone;
  /** Short display label — "Today", "Aug 7", or "Aug 1 · late". */
  label: string;
};

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Whole days from today to `iso`, comparing calendar days rather than exact
 * timestamps — a card due "today at 09:00" is not late at 17:00. */
export function daysUntilDue(iso: string, now = new Date()): number {
  const due = startOfDay(new Date(iso));
  const today = startOfDay(now);
  return Math.round((due.getTime() - today.getTime()) / 86_400_000);
}

export function formatDueDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function dueInfo(iso: string, now = new Date()): DueInfo {
  const days = daysUntilDue(iso, now);
  const short = formatDueDate(iso);
  if (days < 0) return { tone: "late", label: `${short} · late` };
  if (days === 0) return { tone: "soon", label: "Today" };
  if (days <= 2) return { tone: "soon", label: short };
  return { tone: "calm", label: short };
}

/** Tailwind classes per tone, using the Lane warn/danger token pairs. */
export const DUE_TONE_CLASS: Record<DueTone, string> = {
  late: "bg-danger-soft text-destructive",
  soon: "bg-warn-soft text-warn",
  calm: "bg-secondary text-muted-foreground",
};
