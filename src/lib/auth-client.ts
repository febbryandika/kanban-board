import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

// No baseURL needed: the client defaults to the current origin, which is the
// same Next.js app that mounts the auth route handler.
export const authClient = createAuthClient({
  // Mirrors the server-side `admin()` plugin so `authClient.admin.*` is typed.
  plugins: [adminClient()],
});

export const { signIn, signUp, signOut, useSession } = authClient;
