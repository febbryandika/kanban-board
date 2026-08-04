import { test as setup, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

import { createBoard, signUp, uniqueName, uniqueUser } from "./helpers/factories";

const authFile = "e2e/.auth/user.json";
const otherFile = "e2e/.auth/other.json";
const adminFile = "e2e/.auth/admin.json";

/** Sign up the primary user once and persist its session for every other test. */
setup("authenticate primary user", async ({ page }) => {
  const user = uniqueUser();
  await signUp(page, user);
  await expect(page).toHaveURL(/\/boards$/);
  await page.context().storageState({ path: authFile });
});

/**
 * Seed a board owned by a *different* user so the unauthorized test has a board
 * the primary user is not a member of. That user's session is discarded; only
 * the board id is written to disk.
 */
setup("seed a board owned by another user", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  try {
    await signUp(page, uniqueUser());
    const url = await createBoard(page, uniqueName("Other Board"));
    const boardId = url.split("/board/")[1];
    fs.mkdirSync(path.dirname(otherFile), { recursive: true });
    fs.writeFileSync(otherFile, JSON.stringify({ boardId, url }));
  } finally {
    await context.close();
  }
});

/**
 * Sign up a second account and promote it to admin directly in the database.
 *
 * There is deliberately no in-app way to mint the first admin — that would be a
 * privilege-escalation path in production. Bootstrapping happens out of band
 * (a one-off SQL statement in real deployments), so the test does the same.
 */
setup("authenticate an admin user", async ({ page }) => {
  const { config } = await import("dotenv");
  config({ path: ".env" });
  config({ path: ".env.local", override: true });
  const { default: pg } = await import("pg");

  const user = uniqueUser();
  await signUp(page, user);
  await expect(page).toHaveURL(/\/boards$/);

  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const res = await client.query(
      `update "user" set role = 'admin' where email = $1 returning id`,
      [user.email],
    );
    if (res.rowCount !== 1) {
      throw new Error(`could not promote ${user.email} to admin`);
    }
  } finally {
    await client.end();
  }

  // The session cookie predates the role change, but the role is read from the
  // user row on each request, so the existing session is already an admin.
  await page.context().storageState({ path: adminFile });
});
