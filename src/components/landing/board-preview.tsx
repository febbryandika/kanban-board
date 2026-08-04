/**
 * Static miniature of the real board, shown beside the hero copy.
 *
 * Deliberately hand-written rather than rendering the live `BoardColumn` /
 * `CardItem` components: those need a session, a board query and a DndContext,
 * none of which exist on a logged-out marketing page. It mirrors the real
 * board's visual language (label pills, WIP count, tinted column) so what a
 * visitor sees matches what they get.
 */

const COLUMNS = [
  {
    name: "To Do",
    count: "3",
    overWip: false,
    cards: [
      { title: "Research competitor pricing", tag: "Feature", tone: "ok" },
      { title: "Design onboarding flow", tag: "Priority", tone: "danger" },
    ],
  },
  {
    name: "In Progress",
    count: "2/3",
    overWip: false,
    cards: [
      { title: "Build AI card generator", tag: "Feature", tone: "ok" },
      { title: "Drag-and-drop ordering", tag: "Infra", tone: "brand" },
    ],
  },
  {
    name: "Done",
    count: "2",
    overWip: false,
    cards: [{ title: "Define database schema", tag: "Infra", tone: "brand" }],
  },
] as const;

const TAG_CLASS: Record<string, string> = {
  ok: "bg-ok-soft text-ok",
  danger: "bg-danger-soft text-destructive",
  brand: "bg-brand-soft text-brand",
};

export function BoardPreview() {
  return (
    <div
      aria-hidden
      className="rounded-2xl border bg-card p-4 shadow-md"
    >
      <div className="flex items-center gap-2 px-1 pb-3">
        <span className="size-2.5 rounded-[3px] bg-brand" />
        <span className="text-[13.5px] font-semibold">Product Roadmap</span>
        <span className="font-mono text-[11.5px] text-text-3">7 cards</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {COLUMNS.map((col) => (
          <div
            key={col.name}
            className="flex flex-col gap-2 rounded-xl border bg-secondary p-2"
          >
            <div className="flex items-center gap-1.5 px-1">
              <span className="min-w-0 flex-1 truncate text-[11.5px] font-semibold">
                {col.name}
              </span>
              <span className="rounded-full bg-surface-3 px-1.5 font-mono text-[10.5px] font-medium text-muted-foreground">
                {col.count}
              </span>
            </div>

            {col.cards.map((card) => (
              <div
                key={card.title}
                className="flex flex-col gap-1.5 rounded-lg border bg-card p-2 shadow-sm"
              >
                <span
                  className={`self-start rounded-full px-1.5 py-px text-[10px] font-semibold ${TAG_CLASS[card.tone]}`}
                >
                  {card.tag}
                </span>
                <span className="text-[11.5px] leading-snug font-medium">
                  {card.title}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
