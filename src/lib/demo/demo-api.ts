import type {
  BoardCardItem,
  BoardDetail,
  CardActivityEntry,
  CardComment,
} from "@/types/board";

import {
  DEMO_BOARD_ID,
  DEMO_USER_ID,
  createDemoActivity,
  createDemoBoard,
  createDemoComments,
} from "./demo-data";

/**
 * An in-memory stand-in for the app's API, installed only on `/demo`.
 *
 * Intercepting at `fetch` rather than threading a `demo` flag through every
 * hook and component means the demo runs the *real* board: the same
 * KanbanBoard, the same TanStack Query hooks, the same optimistic updates and
 * rollback. Nothing in `src/components/board` or `src/hooks` knows this exists.
 *
 * State lives in a module-level object created per install, so a reload really
 * does reset the demo and one visitor's edits can't leak into another mount.
 *
 * Board labels and member invites are NOT handled here: those go through
 * Server Actions rather than these routes, so the demo hides those controls
 * instead of pretending they work.
 */

type DemoState = {
  board: BoardDetail;
  comments: Record<string, CardComment[]>;
  activity: Record<string, CardActivityEntry[]>;
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function notFound(message = "Not found"): Response {
  return json({ error: { code: "NOT_FOUND", message } }, 404);
}

function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

/** All cards across the board, with their column, for id lookups. */
function allCards(state: DemoState): BoardCardItem[] {
  return state.board.columns.flatMap((c) => c.cards);
}

function findCard(state: DemoState, cardId: string) {
  for (const column of state.board.columns) {
    const card = column.cards.find((c) => c.id === cardId);
    if (card) return { card, column };
  }
  return null;
}

function sortCards(column: { cards: BoardCardItem[] }) {
  column.cards.sort((a, b) => (a.sortOrder < b.sortOrder ? -1 : 1));
}

function recordActivity(
  state: DemoState,
  cardId: string,
  entry: Omit<CardActivityEntry, "id" | "createdAt" | "actorName">,
) {
  const list = state.activity[cardId] ?? [];
  state.activity[cardId] = [
    {
      ...entry,
      id: newId("act"),
      actorName: "You",
      createdAt: new Date().toISOString(),
    },
    ...list,
  ];
}

/** Route table, in the order the real API exposes them. */
async function handle(
  state: DemoState,
  url: URL,
  method: string,
  body: Record<string, unknown> | null,
): Promise<Response | null> {
  const path = url.pathname;

  // --- board ---------------------------------------------------------------
  if (path === `/api/boards/${DEMO_BOARD_ID}` && method === "GET") {
    return json(state.board);
  }

  // --- columns -------------------------------------------------------------
  if (path === "/api/columns" && method === "POST") {
    const column = {
      id: newId("col"),
      name: String(body?.name ?? "New column"),
      sortOrder: String(body?.sortOrder ?? `z${state.board.columns.length}`),
      wip: null,
      cards: [],
    };
    state.board.columns.push(column);
    return json(column, 201);
  }

  const columnMatch = /^\/api\/columns\/([^/]+)$/.exec(path);
  if (columnMatch) {
    const column = state.board.columns.find((c) => c.id === columnMatch[1]);
    if (!column) return notFound("Column not found");

    if (method === "PATCH") {
      if (typeof body?.name === "string") column.name = body.name;
      if (typeof body?.sortOrder === "string") column.sortOrder = body.sortOrder;
      if (body && "wip" in body) {
        column.wip = body.wip === null ? null : Number(body.wip);
      }
      state.board.columns.sort((a, b) => (a.sortOrder < b.sortOrder ? -1 : 1));
      return json(column);
    }
    if (method === "DELETE") {
      state.board.columns = state.board.columns.filter(
        (c) => c.id !== column.id,
      );
      return json({ id: column.id });
    }
  }

  const archiveAllMatch = /^\/api\/columns\/([^/]+)\/archive-all$/.exec(path);
  if (archiveAllMatch && method === "POST") {
    const column = state.board.columns.find((c) => c.id === archiveAllMatch[1]);
    if (!column) return notFound("Column not found");
    const archived = column.cards.length;
    column.cards = [];
    return json({ columnId: column.id, archived });
  }

  // --- cards ---------------------------------------------------------------
  if (path === "/api/cards" && method === "POST") {
    const column = state.board.columns.find((c) => c.id === body?.columnId);
    if (!column) return notFound("Column not found");
    const card: BoardCardItem = {
      id: newId("card"),
      columnId: column.id,
      title: String(body?.title ?? "Untitled"),
      description: body?.description ? String(body.description) : null,
      dueDate: null,
      sortOrder: `z${column.cards.length}`,
      assigneeId: null,
      labels: [],
      commentCount: 0,
    };
    column.cards.push(card);
    recordActivity(state, card.id, {
      type: "created",
      meta: { column: column.name },
    });
    return json(card, 201);
  }

  const cardMatch = /^\/api\/cards\/([^/]+)$/.exec(path);
  if (cardMatch && method === "PATCH") {
    const found = findCard(state, cardMatch[1]);
    if (!found) return notFound("Card not found");
    const { card, column } = found;

    if (typeof body?.title === "string" && body.title !== card.title) {
      recordActivity(state, card.id, {
        type: "renamed",
        meta: { from: card.title, to: body.title },
      });
      card.title = body.title;
    }
    if (body && "description" in body) {
      card.description = body.description === null ? null : String(body.description);
    }
    if (body && "dueDate" in body) {
      const next = body.dueDate === null ? null : String(body.dueDate);
      if (next !== card.dueDate) {
        recordActivity(state, card.id, {
          type: next === null ? "due_cleared" : "due_set",
          meta: next === null ? null : { dueDate: next },
        });
      }
      card.dueDate = next;
    }
    if (body && "assigneeId" in body) {
      const next = body.assigneeId === null ? null : String(body.assigneeId);
      if (next !== card.assigneeId) {
        recordActivity(state, card.id, {
          type: next === null ? "unassigned" : "assigned",
          meta: next === null ? null : { assigneeId: next },
        });
      }
      card.assigneeId = next;
    }
    if (typeof body?.sortOrder === "string") card.sortOrder = body.sortOrder;

    if (typeof body?.columnId === "string" && body.columnId !== column.id) {
      const target = state.board.columns.find((c) => c.id === body.columnId);
      if (!target) return notFound("Target column not found");
      column.cards = column.cards.filter((c) => c.id !== card.id);
      card.columnId = target.id;
      target.cards.push(card);
      sortCards(target);
      recordActivity(state, card.id, {
        type: "moved",
        meta: { from: column.name, to: target.name },
      });
    } else {
      sortCards(column);
    }

    return json(card);
  }

  const archiveMatch = /^\/api\/cards\/([^/]+)\/archive$/.exec(path);
  if (archiveMatch && method === "PATCH") {
    const found = findCard(state, archiveMatch[1]);
    if (!found) return notFound("Card not found");
    const { card, column } = found;
    if (body?.isArchived) {
      column.cards = column.cards.filter((c) => c.id !== card.id);
    }
    return json({ ...card, isArchived: Boolean(body?.isArchived) });
  }

  // --- card labels (toggling existing labels; label CRUD is a Server Action) -
  const labelsMatch = /^\/api\/cards\/([^/]+)\/labels$/.exec(path);
  if (labelsMatch && (method === "POST" || method === "DELETE")) {
    const found = findCard(state, labelsMatch[1]);
    if (!found) return notFound("Card not found");
    const label = state.board.labels.find((l) => l.id === body?.labelId);
    if (!label) return notFound("Label not found");

    if (method === "POST") {
      if (!found.card.labels.some((l) => l.id === label.id)) {
        found.card.labels.push({ ...label });
        recordActivity(state, found.card.id, {
          type: "label_added",
          meta: { label: label.name },
        });
      }
    } else {
      found.card.labels = found.card.labels.filter((l) => l.id !== label.id);
      recordActivity(state, found.card.id, {
        type: "label_removed",
        meta: { label: label.name },
      });
    }
    return json({ cardId: found.card.id, labelId: label.id });
  }

  // --- comments ------------------------------------------------------------
  const commentsMatch = /^\/api\/cards\/([^/]+)\/comments$/.exec(path);
  if (commentsMatch) {
    const cardId = commentsMatch[1];
    const found = findCard(state, cardId);
    if (!found) return notFound("Card not found");

    if (method === "GET") return json(state.comments[cardId] ?? []);

    if (method === "POST") {
      const comment: CardComment = {
        id: newId("cm"),
        cardId,
        userId: DEMO_USER_ID,
        authorName: "You",
        content: String(body?.content ?? ""),
        createdAt: new Date().toISOString(),
      };
      state.comments[cardId] = [...(state.comments[cardId] ?? []), comment];
      found.card.commentCount = state.comments[cardId].length;
      return json(comment, 201);
    }

    if (method === "DELETE") {
      const commentId = url.searchParams.get("commentId");
      state.comments[cardId] = (state.comments[cardId] ?? []).filter(
        (c) => c.id !== commentId,
      );
      found.card.commentCount = state.comments[cardId].length;
      return json({ id: commentId });
    }
  }

  // --- activity ------------------------------------------------------------
  const activityMatch = /^\/api\/cards\/([^/]+)\/activity$/.exec(path);
  if (activityMatch && method === "GET") {
    return json(state.activity[activityMatch[1]] ?? []);
  }

  // --- AI ------------------------------------------------------------------
  if (path === "/api/ai/card-generate" && method === "POST") {
    const idea = String(body?.idea ?? "").trim();
    const title = idea.charAt(0).toUpperCase() + idea.slice(1).replace(/\.$/, "");
    // A canned shape, not a real model call — the demo has no session and no
    // API key. Deliberately obvious that it's illustrative.
    await new Promise((r) => setTimeout(r, 900));
    return json({
      title: title || "A clearer version of that idea",
      description: `${idea || "This idea"} — captured as a card so it stops living in your head. In the real app an AI model writes this from your rough note.`,
      acceptanceCriteria: [
        "The happy path works end to end",
        "Empty and error states are handled",
        "Someone other than the author has tried it",
      ],
    });
  }

  return null; // not a demo route — let the real fetch handle it
}

/**
 * Install the interceptor. Returns a teardown that restores the original
 * `fetch`, so leaving `/demo` fully removes it.
 */
let installed: (() => void) | null = null;

export function installDemoApi(): () => void {
  // Idempotent: StrictMode renders twice in development, and installing over an
  // already-patched fetch would make teardown restore the patched version
  // rather than the browser's.
  if (installed) return installed;

  const state: DemoState = {
    board: createDemoBoard(),
    comments: createDemoComments(),
    activity: createDemoActivity(),
  };

  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const raw =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    const url = new URL(raw, window.location.origin);

    // Only same-origin /api/* is ours; everything else (Next's own RSC and
    // Server Action requests included) passes straight through.
    if (url.origin !== window.location.origin || !url.pathname.startsWith("/api/")) {
      return originalFetch(input as RequestInfo, init);
    }

    const method = (
      init?.method ??
      (typeof input === "object" && "method" in input ? input.method : "GET")
    ).toUpperCase();

    let body: Record<string, unknown> | null = null;
    if (typeof init?.body === "string") {
      try {
        body = JSON.parse(init.body);
      } catch {
        body = null;
      }
    }

    const response = await handle(state, url, method, body);
    return response ?? originalFetch(input as RequestInfo, init);
  };

  installed = () => {
    window.fetch = originalFetch;
    installed = null;
  };
  return installed;
}

export { allCards };
