export type BoardMemberView = {
  userId: string;
  name: string;
  email: string;
  role: "owner" | "member";
};

export type BoardListItem = {
  id: string;
  name: string;
  bgColor: string;
  role: "owner" | "member";
};

/** Derived board stats for the boards-list tile: per-column card counts (which
 * drive the segmented progress bar) and the board's last-touched timestamp. */
export type BoardStats = {
  columns: { id: string; cardCount: number }[];
  updatedAt: string;
};
