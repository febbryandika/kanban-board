/** Coarse "edited 12m ago" strings for the boards list. Coarse on purpose: the
 * value is a freshness hint, not a timestamp, and rounding avoids a
 * server/client mismatch from the two rendering a second apart. */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function formatRelative(iso: string, now = Date.now()): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";

  const diff = now - then;
  if (diff < 0) return "just now"; // clock skew
  if (diff < MINUTE) return "just now";
  if (diff < HOUR) return `edited ${Math.floor(diff / MINUTE)}m ago`;
  if (diff < DAY) return `edited ${Math.floor(diff / HOUR)}h ago`;
  if (diff < 2 * DAY) return "edited yesterday";
  if (diff < 7 * DAY) return `edited ${Math.floor(diff / DAY)}d ago`;

  return `edited ${new Date(then).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })}`;
}
