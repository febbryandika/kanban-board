import { Skeleton } from "@/components/ui/skeleton";

/** Loading placeholder shown while the board query is pending. Mirrors the real
 * board layout (muted columns with a header + a few cards) so the swap to live
 * data doesn't shift the layout. */
export function BoardSkeleton() {
  return (
    <div className="flex items-start gap-3.5 p-[18px]" aria-hidden>
      {[3, 2, 1].map((cardCount, col) => (
        <div
          key={col}
          className="flex w-[290px] shrink-0 flex-col gap-2.5 rounded-xl border bg-secondary p-2.5"
        >
          <div className="flex items-center gap-1.5 px-1">
            <Skeleton className="size-3 rounded-sm" />
            <Skeleton className="h-4 w-24" />
            <div className="flex-1" />
            <Skeleton className="h-5 w-6 rounded-full" />
          </div>
          <div className="flex flex-col gap-2.5">
            {Array.from({ length: cardCount }).map((_, i) => (
              <Skeleton key={i} className="h-[76px] rounded-lg" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
