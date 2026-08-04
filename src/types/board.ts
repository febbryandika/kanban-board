/** Shape of the `GET /api/boards/:id` payload, shared by the route handler,
 * the `useBoard` hook, and the board components. JSON-serialized: timestamps
 * are ISO strings. Nested (board → columns → cards → labels) so the future
 * optimistic move reducer can relocate a card between column arrays. */

export type BoardLabel = { id: string; name: string; color: string };

export type BoardCardItem = {
  id: string;
  columnId: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  sortOrder: string;
  assigneeId: string | null;
  labels: BoardLabel[];
  /** Comment count for the card-face badge; the comments themselves are
   * fetched separately when the modal opens. */
  commentCount: number;
};

export type BoardColumnWithCards = {
  id: string;
  name: string;
  sortOrder: string;
  /** Work-in-progress limit; null means no limit. */
  wip: number | null;
  cards: BoardCardItem[];
};

/** A board member, resolved against the Better Auth user table, so the UI can
 * render assignee names/avatars and the assignee picker. */
export type BoardMemberInfo = {
  userId: string;
  name: string;
  email: string;
  image: string | null;
  role: "owner" | "member";
};

export type BoardDetail = {
  id: string;
  name: string;
  bgColor: string;
  role: "owner" | "member";
  currentUserId: string;
  labels: BoardLabel[];
  members: BoardMemberInfo[];
  columns: BoardColumnWithCards[];
};

/** One entry in a card's activity timeline, as returned by
 * `GET /api/cards/:id/activity` (newest first). `meta` carries event-specific
 * detail — e.g. `{ from: "To Do", to: "Doing" }` for a move. */
export type CardActivityEntry = {
  id: string;
  type:
    | "created"
    | "moved"
    | "renamed"
    | "archived"
    | "unarchived"
    | "label_added"
    | "label_removed"
    | "assigned"
    | "unassigned"
    | "due_set"
    | "due_cleared";
  meta: Record<string, string | null> | null;
  actorName: string;
  createdAt: string;
};

/** An archived card, as returned by `GET /api/archive` (workspace-wide, so it
 * carries its board and column for the "Board · was in Column" line). */
export type ArchivedCard = {
  id: string;
  title: string;
  boardId: string;
  boardName: string;
  boardColor: string;
  columnName: string;
};

/** A dated card in the calendar window, as returned by `GET /api/calendar`. */
export type CalendarCard = {
  id: string;
  title: string;
  dueDate: string;
  boardId: string;
  boardName: string;
  boardColor: string;
  columnName: string;
};

/** A card comment with its author's name resolved, as returned by
 * `GET /api/cards/:id/comments` (chronological). */
export type CardComment = {
  id: string;
  cardId: string;
  userId: string;
  authorName: string;
  content: string;
  createdAt: string;
};
