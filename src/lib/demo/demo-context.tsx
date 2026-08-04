"use client";

import { createContext, useContext } from "react";

/**
 * Marks the subtree as running against the in-memory demo backend.
 *
 * Defaults to `false`, so every existing mount of the board is unaffected —
 * only `/demo` opts in. Board components read this to hide the two controls
 * that go through Server Actions (board-label CRUD, member invites) rather
 * than the API routes `demo-api.ts` intercepts.
 */
const DemoContext = createContext(false);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  return <DemoContext.Provider value={true}>{children}</DemoContext.Provider>;
}

export function useIsDemo(): boolean {
  return useContext(DemoContext);
}
