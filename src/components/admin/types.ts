export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  banned: boolean;
  banReason: string | null;
  createdAt: string;
  /** How many boards this person belongs to — shown before deletion, since
   * deleting drops their memberships. */
  boardCount: number;
  /** True for the signed-in admin's own row; self-actions are blocked. */
  isSelf: boolean;
};
