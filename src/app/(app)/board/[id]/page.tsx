import { KanbanBoard } from "@/components/board/kanban-board";

/** Board detail page. Auth is guarded by the `(app)` group layout; membership is
 * enforced by `GET /api/boards/:id` (consumed via `useBoard`).
 *
 * `?card=` deep-links straight to a card's modal — that's how the calendar opens
 * a card on a board it isn't currently showing. Read here on the server rather
 * than with `useSearchParams()` in the client, which would require wrapping the
 * board in a Suspense boundary. */
export default async function BoardPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ card?: string }>;
}) {
  const { id } = await params;
  const { card } = await searchParams;
  return <KanbanBoard boardId={id} initialCardId={card ?? null} />;
}
