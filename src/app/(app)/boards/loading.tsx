import { Skeleton } from "@/components/ui/skeleton";

/** Route-level fallback shown while the board list (a Server Component) fetches,
 * so navigating to /boards shows structure instead of a blank flash. Mirrors the
 * real page layout in boards/page.tsx. */
export default function BoardsLoading() {
  return (
    <main
      className="mx-auto flex w-full max-w-[1000px] flex-1 flex-col gap-[18px] px-6 pt-6 pb-10"
      aria-hidden
    >
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-4 w-44" />
        </div>
        <Skeleton className="h-9 w-32 rounded-md" />
      </header>
      <ul className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]">
        {Array.from({ length: 6 }).map((_, i) => (
          <li
            key={i}
            className="flex flex-col gap-3.5 rounded-xl border bg-card p-4"
          >
            <div className="flex items-start gap-2.5">
              <Skeleton className="size-8 shrink-0 rounded-lg" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
            <Skeleton className="h-1.5 rounded-full" />
            <div className="flex items-center justify-between">
              <Skeleton className="size-6 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
