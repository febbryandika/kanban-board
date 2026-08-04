import { ArchiveList } from "@/components/archive/archive-list";

/** Workspace-wide archive. Auth is guarded by the `(app)` layout; the list
 * itself is scoped per-row by the membership join in `GET /api/archive`. */
export default function ArchivePage() {
  return (
    <>
      <header className="flex min-h-[57px] shrink-0 items-center gap-2.5 border-b bg-card px-[18px] py-3">
        <h1 className="text-[15px] font-semibold tracking-[-0.015em]">
          Archive
        </h1>
      </header>

      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col gap-4 overflow-y-auto px-6 pt-6 pb-10">
        <div className="flex flex-col gap-1">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em]">
            Archived cards
          </h2>
          <p className="text-[13px] text-muted-foreground">
            A soft delete, not a shredder.
          </p>
        </div>
        <ArchiveList />
      </main>
    </>
  );
}
