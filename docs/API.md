# API & Server Actions Reference

The backend uses **two server patterns**, each chosen deliberately:

- **Route Handlers** (`src/app/api/**`) — board reads and *interactive* mutations (card/column create, move, archive, comments, labels). Consumed by **TanStack Query** hooks so drag-and-drop gets optimistic updates with rollback.
- **Server Actions** (`src/actions/**`) — *form-style* mutations (create/rename/delete board, member management, label CRUD). Each validates with Zod, checks membership/ownership, then calls `revalidatePath`.

**Authorization.** Every board/column/card/comment mutation calls `requireMember(boardId)` — the user must have a `board_members` row for the target board. Owner-only operations (delete board, manage members) additionally use `requireOwner(boardId)`. There are **no public boards**.

All validation rules live in [`src/lib/validations.ts`](../src/lib/validations.ts) and are shared across handlers, actions, and client forms.

## Error response shape

Every Route Handler returns errors as:

```json
{ "error": { "code": "string", "message": "string" } }
```

| Code | Status | Meaning |
| --- | --- | --- |
| `VALIDATION` | 400 | Body failed the Zod schema |
| `UNAUTHORIZED` | 401 | No authenticated session |
| `FORBIDDEN` | 403 | Authenticated but not a member / not the owner |
| `NOT_FOUND` | 404 | Board, column, card, label, or comment not found |
| `RATE_LIMITED` | 429 | AI endpoint per-user limit hit (sets `Retry-After`) |
| `AI_TIMEOUT` | 504 | AI generation exceeded the 15s budget |
| `AI_GENERATION_FAILED` | 502 | AI returned malformed output or the provider errored |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

Server Actions don't throw HTTP errors; they return a discriminated `ActionResult` (see [Server Actions](#server-actions)).

---

## Route Handlers

All require a session + board membership unless noted. Paths are under `/api`.

> **Two authorization shapes.** Board-scoped handlers call
> `requireMember(boardId)`. `GET /api/archive` and `GET /api/calendar` are
> workspace-wide, so there is no single board id to check: they call
> `requireSession()` and then join through `board_members` filtered to the
> session user. That join **is** the membership check, applied per row, and is
> equivalent to `requireMember` for every board the query can reach.

### `GET /api/boards/:id`

Full board in one payload: columns → cards → labels, plus members and the caller's role. Archived cards are excluded.

**Response `200`** — [`BoardDetail`](../src/types/board.ts) (timestamps are ISO strings):

```ts
{
  id: string;
  name: string;
  bgColor: string;
  role: "owner" | "member";        // the caller's role
  currentUserId: string;
  labels:  { id; name; color }[];
  members: { userId; name; email; image; role }[];
  columns: {
    id; name; sortOrder;
    cards: {
      id; columnId; title; description; dueDate;
      sortOrder; assigneeId; labels: { id; name; color }[];
    }[];
  }[];
}
```

### `POST /api/columns`

Create a column, appended after the last one (`sortOrder` via `keyForAppend`).

- **Body** (`createColumnSchema`): `{ boardId: string, name: string (1–40) }`
- **Response `201`**: `{ id, boardId, name, sortOrder }`

### `PATCH /api/columns/:id`

Rename, reorder, and/or set a column's WIP limit. At least one field required.

- **Body** (`updateColumnSchema`): `{ name?: string (1–40), sortOrder?: string, wip?: number (1–99) | null }`
- **Response `200`**: the updated column

`wip: null` clears the limit. The limit is **advisory** — the server never
rejects a move for exceeding it; the UI turns the column's count pill and a
banner warn-coloured.

### `POST /api/columns/:id/archive-all`

Archive every non-archived card in the column in one `UPDATE`, rather than N
client-side PATCHes. Soft delete only — each card keeps its `sortOrder`, so
restoring puts it back where it was.

- **Response `200`**: `{ columnId: string, archived: number }`

### `DELETE /api/columns/:id`

Delete a column. FK cascade removes its cards (and their comments + label links).

- **Response `200`**: `{ id }`

### `POST /api/cards`

Create a card, appended at the end of its column.

- **Body** (`createCardSchema`): `{ columnId: string, title: string (1–200), description?: string (≤5000) }`
- **Response `201`**: the created card row

### `PATCH /api/cards/:id`

Dual-purpose: a **move** (`columnId` + `sortOrder`) or **field edits** from the modal (`title`, `description`, `dueDate`, `assigneeId`). At least one field required; only the targeted row is written.

- **Body** (`updateCardSchema`, all optional):
  ```ts
  {
    columnId?: string;
    sortOrder?: string;
    title?: string;                       // 1–200
    description?: string | null;          // ≤5000, null clears
    dueDate?: string | null;              // ISO datetime, null clears
    assigneeId?: string | null;           // null clears
  }
  ```
- **Guards**: a new `columnId` must belong to the **same board**; a new `assigneeId` must be a board member.
- **Response `200`**: the updated card

### `PATCH /api/cards/:id/archive`

Soft-delete toggle **in both directions**. Archived cards are hidden from
`GET /api/boards/:id` but never hard-deleted. Restoring from the Archive view
uses this same endpoint with `isArchived: false` — there is no separate
unarchive route.

- **Body** (`archiveCardSchema`): `{ isArchived: boolean }`
- **Response `200`**: the updated card

### `GET /api/cards/:id/activity`

A card's activity timeline, newest first, capped at **50** entries. Kept out of
`GET /api/boards/:id` on purpose: activity is per-card and unbounded, so folding
it in would multiply the board payload by every card on every load.

**Response `200`** — `CardActivityEntry[]`:

```ts
{
  id: string;
  type: "created" | "moved" | "renamed" | "archived" | "unarchived"
      | "label_added" | "label_removed" | "assigned" | "unassigned"
      | "due_set" | "due_cleared";
  meta: Record<string, string | null> | null;  // e.g. { from: "To Do", to: "Doing" }
  actorName: string;                           // joined from `user` at read time
  createdAt: string;                           // ISO
}[]
```

### `GET /api/archive`

Every archived card across the boards the caller belongs to. Session-scoped (see
the note above), not board-scoped.

**Response `200`** — `ArchivedCard[]`:

```ts
{ id, title, boardId, boardName, boardColor, columnName }[]
```

### `GET /api/calendar?from=&to=`

Dated, non-archived cards across the caller's boards within an inclusive ISO
window. Session-scoped.

- **Query** (`calendarRangeSchema`): `from`, `to` — ISO datetimes, `from <= to`
- **Response `200`** — `CalendarCard[]`:

```ts
{ id, title, dueDate, boardId, boardName, boardColor, columnName }[]
```

### `GET /api/cards/:id/comments`

List a card's comments, oldest-first, with author names resolved.

- **Response `200`**: [`CardComment[]`](../src/types/board.ts) — `{ id, cardId, userId, authorName, content, createdAt }[]`

### `POST /api/cards/:id/comments`

Add a comment authored by the current user.

- **Body** (`createCommentSchema`): `{ content: string (1–2000) }`
- **Response `201`**: the created `CardComment`

### `DELETE /api/cards/:id/comments?commentId=…`

Delete a comment. Allowed for the **comment author** or the **board owner** (moderation).

- **Query**: `commentId` (required)
- **Response `200`**: `{ id }` — or `403` if neither author nor owner

### `POST /api/cards/:id/labels`

Apply a board label to the card. The label must belong to the card's board. Re-applying an existing label is idempotent (the `uq_card_label` race is treated as success).

- **Body** (`cardLabelSchema`): `{ labelId: string }`
- **Response `200`**: `{ cardId, labelId }`

### `DELETE /api/cards/:id/labels`

Remove a label from the card.

- **Body** (`cardLabelSchema`): `{ labelId: string }`
- **Response `200`**: `{ cardId, labelId }`

### `POST /api/ai/card-generate`

Turn a rough idea into a card draft. **Session-required but not board-gated** — it touches no board data and only returns a draft to pre-fill the add-card form (never auto-creates a card). Model: `gpt-4.1-mini` via the Vercel AI SDK `generateObject`. 15s timeout; per-user rate limit.

- **Body** (`aiCardGenerateSchema`): `{ idea: string (1–500), boardContext?: string (≤500) }`
- **Response `200`** (`aiCardOutputSchema`): `{ title: string, description: string, acceptanceCriteria: string[] (≤5) }`
- **Errors**: `401` · `400 VALIDATION` · `429 RATE_LIMITED` · `504 AI_TIMEOUT` · `502 AI_GENERATION_FAILED`

---

## The demo backend

`/demo` renders the same `KanbanBoard` as the real app, but a client-side
interceptor (`src/lib/demo/demo-api.ts`) patches `window.fetch` and answers
every `/api/*` route from memory. Nothing in `src/components/board` or
`src/hooks` knows about it — the demo exercises the real components, the real
TanStack Query hooks, and the real optimistic-update-and-rollback paths.

Consequences worth knowing:

- **No database rows and no account** are created by a visitor.
- **Server Actions can't be intercepted this way**, so the two controls that use
  them — board-label CRUD and member invites — are hidden in demo mode via
  `useIsDemo()` rather than left to fail. Toggling an *existing* label onto a
  card still works, because that path is an API route.
- **`dragCardToColumn` in the E2E helpers takes `awaitNetwork: false`** for demo
  tests: with `fetch` patched, no response ever reaches the network and
  `waitForResponse` would hang.
- An E2E test asserts the demo issues **zero** non-auth `/api/*` network
  requests, which is what proves a logged-out visitor never hits a 401.

## Admin (Server Actions)

All live in `src/actions/admin.ts` and call `requireAdmin()` before anything
else. They're gated server-side rather than only hidden in the UI, because a
Server Action is a directly addressable POST endpoint.

| Action | Effect | Notes |
| --- | --- | --- |
| `adminCreateUser` | Creates an account with an initial password | Goes through `/admin/create-user`, so it works while public sign-up is closed. Rejects a duplicate email up front. |
| `adminSetPassword` | Replaces someone's password | Existing sessions stay valid. |
| `adminSetRole` | Promotes/demotes between `user` and `admin` | Refuses to act on the caller. |
| `adminSetBanned` | Bans or unbans | Refuses to act on the caller. |
| `adminDeleteUser` | Deletes the account | Refuses to act on the caller. Deletes `board_members` rows first — that column is an app-layer reference with no FK, so nothing cascades. |

The self-action guards aren't politeness: demoting, banning or deleting yourself
as the only admin locks everyone out of user management with no recovery path
short of editing the database. The UI additionally hides demote for the last
remaining admin.

**Public sign-up.** `POST /api/auth/sign-up/email` returns
`403 SIGNUP_DISABLED` unless `ALLOW_PUBLIC_SIGNUP="true"`. Enforced by a Better
Auth `before` hook in `src/lib/auth.ts`, not by hiding the page — the endpoint is
the actual door and is reachable with curl.

**Deleted users and comments.** `GET /api/cards/:id/comments` LEFT joins `user`
and falls back to `"Former member"`. An inner join would make a deleted person's
comments vanish from every card, losing discussion history as a side effect of
revoking access.

## Server Actions

Defined in [`src/actions/board.ts`](../src/actions/board.ts) and [`src/actions/label.ts`](../src/actions/label.ts). Each returns an `ActionResult`:

```ts
type ActionResult<T> =
  | { ok: true;  data: T }
  | { ok: false; error: { code: string; message: string } };
```

Board/member actions take `FormData`; label actions take a typed input object.

| Action | Auth | Input (schema) | Effect | Revalidates |
| --- | --- | --- | --- | --- |
| `createBoard` | session | `createBoardSchema` — `name (1–60)`, `bgColor (hex)` | Creates board + owner membership, seeds **To Do / In Progress / Done** | `/boards` |
| `renameBoard` | member | `renameBoardSchema` — `id`, `name (1–60)` | Renames a board | `/boards` |
| `deleteBoard` | **owner** | `deleteBoardSchema` — `id` | Deletes board (cascades everything) | `/boards` |
| `inviteMember` | **owner** | `inviteMemberSchema` — `boardId`, `email` | Adds an existing user by email. Errors: `USER_NOT_FOUND`, `SELF_INVITE`, `ALREADY_MEMBER` | `/boards` |
| `removeMember` | **owner** | `removeMemberSchema` — `boardId`, `userId` | Removes a member. Errors: `NOT_MEMBER`, `CANNOT_REMOVE_OWNER` | `/boards` |
| `leaveBoard` | member | `leaveBoardSchema` — `boardId` | Leave a board you were invited to. Error: `OWNER_CANNOT_LEAVE` | `/boards` |
| `createLabel` | member | `createLabelSchema` — `boardId`, `name (1–30)`, `color (hex)` | Creates a board label | `/board/:boardId` |
| `updateLabel` | member | `updateLabelSchema` — `id`, `name (1–30)`, `color (hex)` | Updates a label | `/board/:boardId` |
| `deleteLabel` | member | `deleteLabelSchema` — `id` | Deletes a label (cascades `card_labels`) | `/board/:boardId` |

> The owner cannot be invited again, removed, or leave — they must delete the board to step down, so a board always has exactly one owner.
