import { KanbanBoard } from "@/components/board/kanban-board";

/** Board detail page. Auth is guarded by the `(app)` group layout; membership is
 * enforced by `GET /api/boards/:id` (consumed via `useBoard`). */
export default async function BoardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <KanbanBoard boardId={id} />;
}
