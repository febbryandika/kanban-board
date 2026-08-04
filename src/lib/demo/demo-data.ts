import type {
  BoardDetail,
  CardActivityEntry,
  CardComment,
} from "@/types/board";

/** Board id the demo route uses. Never hits the database. */
export const DEMO_BOARD_ID = "demo-board";

export const DEMO_USER_ID = "demo-you";

/** Members shown in the assignee picker and avatar stack. The first is "you". */
export const DEMO_MEMBERS = [
  {
    userId: DEMO_USER_ID,
    name: "You",
    email: "you@example.com",
    image: null,
    role: "owner" as const,
  },
  {
    userId: "demo-bruno",
    name: "Bruno Diaz",
    email: "bruno@example.com",
    image: null,
    role: "member" as const,
  },
  {
    userId: "demo-mina",
    name: "Mina Okafor",
    email: "mina@example.com",
    image: null,
    role: "member" as const,
  },
];

const LABELS = [
  { id: "demo-l1", name: "Feature", color: "#22c55e" },
  { id: "demo-l2", name: "Priority", color: "#ef4444" },
  { id: "demo-l3", name: "Design", color: "#a855f7" },
  { id: "demo-l4", name: "Infra", color: "#06b6d4" },
];

/** Due dates are relative to now, so "late" and "Today" stay true whenever
 * someone opens the demo — a fixed date would go stale within days. */
function inDays(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(12, 0, 0, 0);
  return d.toISOString();
}

/** A fresh copy each time, so one visitor's edits never leak into the next
 * mount (and a reload genuinely resets the demo). */
export function createDemoBoard(): BoardDetail {
  return {
    id: DEMO_BOARD_ID,
    name: "Product Roadmap",
    bgColor: "#6366f1",
    role: "owner",
    currentUserId: DEMO_USER_ID,
    labels: LABELS.map((l) => ({ ...l })),
    members: DEMO_MEMBERS.map((m) => ({ ...m })),
    columns: [
      {
        id: "demo-c1",
        name: "To Do",
        sortOrder: "a0",
        wip: null,
        cards: [
          {
            id: "demo-k1",
            columnId: "demo-c1",
            title: "Research competitor pricing",
            description:
              "Pull public pricing for the four tools people compare us to. One table, no essay.",
            dueDate: inDays(3),
            sortOrder: "a0",
            assigneeId: "demo-bruno",
            labels: [LABELS[0]],
            commentCount: 1,
          },
          {
            id: "demo-k2",
            columnId: "demo-c1",
            title: "Design onboarding flow",
            description:
              "Three screens max. If someone can't make their first board in 40 seconds, we've failed.",
            dueDate: inDays(-2),
            sortOrder: "a1",
            assigneeId: "demo-mina",
            labels: [LABELS[1], LABELS[2]],
            commentCount: 0,
          },
          {
            id: "demo-k3",
            columnId: "demo-c1",
            title: "Set up product analytics",
            description: null,
            dueDate: null,
            sortOrder: "a2",
            assigneeId: null,
            labels: [LABELS[3]],
            commentCount: 0,
          },
        ],
      },
      {
        id: "demo-c2",
        name: "In Progress",
        sortOrder: "a1",
        // Seeded at the limit so the WIP warning is one drag away.
        wip: 2,
        cards: [
          {
            id: "demo-k4",
            columnId: "demo-c2",
            title: "Build AI card generator",
            description:
              "A rough idea goes in, a title + description + acceptance criteria comes out. It never saves the card for you — you review first.",
            dueDate: inDays(0),
            sortOrder: "a0",
            assigneeId: DEMO_USER_ID,
            labels: [LABELS[0], LABELS[1]],
            commentCount: 1,
          },
          {
            id: "demo-k5",
            columnId: "demo-c2",
            title: "Implement drag-and-drop ordering",
            description:
              "Fractional indexing means a drag writes one row, never renumbers the siblings.",
            dueDate: null,
            sortOrder: "a1",
            assigneeId: "demo-bruno",
            labels: [LABELS[0], LABELS[3]],
            commentCount: 0,
          },
        ],
      },
      {
        id: "demo-c3",
        name: "Done",
        sortOrder: "a2",
        wip: null,
        cards: [
          {
            id: "demo-k6",
            columnId: "demo-c3",
            title: "Define database schema",
            description: "Seven tables, cascade deletes, cuid2 ids.",
            dueDate: null,
            sortOrder: "a0",
            assigneeId: DEMO_USER_ID,
            labels: [LABELS[3]],
            commentCount: 0,
          },
          {
            id: "demo-k7",
            columnId: "demo-c3",
            title: "Wire up GitHub Actions CI",
            description: "Lint, typecheck and unit tests on every push to main.",
            dueDate: null,
            sortOrder: "a1",
            assigneeId: "demo-bruno",
            labels: [LABELS[3]],
            commentCount: 0,
          },
        ],
      },
    ],
  };
}

export function createDemoComments(): Record<string, CardComment[]> {
  const ago = (mins: number) =>
    new Date(Date.now() - mins * 60_000).toISOString();
  return {
    "demo-k1": [
      {
        id: "demo-cm1",
        cardId: "demo-k1",
        userId: "demo-mina",
        authorName: "Mina Okafor",
        content: "Trello and Linear are the two that come up most in calls.",
        createdAt: ago(180),
      },
    ],
    "demo-k4": [
      {
        id: "demo-cm2",
        cardId: "demo-k4",
        userId: DEMO_USER_ID,
        authorName: "You",
        content:
          "Using generateObject with a Zod schema so the output stays structured and type-safe.",
        createdAt: ago(45),
      },
    ],
  };
}

export function createDemoActivity(): Record<string, CardActivityEntry[]> {
  const ago = (mins: number) =>
    new Date(Date.now() - mins * 60_000).toISOString();
  return {
    "demo-k4": [
      {
        id: "demo-a1",
        type: "moved",
        meta: { from: "To Do", to: "In Progress" },
        actorName: "You",
        createdAt: ago(90),
      },
      {
        id: "demo-a2",
        type: "label_added",
        meta: { label: "Priority" },
        actorName: "Bruno Diaz",
        createdAt: ago(300),
      },
      {
        id: "demo-a3",
        type: "created",
        meta: { column: "To Do" },
        actorName: "You",
        createdAt: ago(1440),
      },
    ],
    "demo-k1": [
      {
        id: "demo-a4",
        type: "created",
        meta: { column: "To Do" },
        actorName: "Bruno Diaz",
        createdAt: ago(2880),
      },
    ],
  };
}
