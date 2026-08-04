import { CalendarView } from "@/components/calendar/calendar-view";

/** Due-date calendar across every board the user belongs to. Auth is guarded by
 * the `(app)` layout; rows are scoped by the membership join in
 * `GET /api/calendar`. */
export default function CalendarPage() {
  return (
    <>
      <header className="flex min-h-[57px] shrink-0 items-center gap-2.5 border-b bg-card px-[18px] py-3">
        <h1 className="text-[15px] font-semibold tracking-[-0.015em]">
          Due dates
        </h1>
        <span className="font-mono text-[11.5px] text-text-3">
          across all boards
        </span>
      </header>

      <main className="flex flex-1 flex-col overflow-y-auto p-[22px]">
        <CalendarView />
      </main>
    </>
  );
}
