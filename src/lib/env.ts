import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    DATABASE_URL: z.string().url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    /**
     * Public base URL Better Auth signs cookies and callbacks against; it must
     * match the origin people actually browse or sign-in fails the origin check.
     *
     * Production sets it explicitly, because VERCEL_URL there is the immutable
     * per-deployment hostname, not the stable alias users visit. Preview
     * deployments get a fresh hostname each build, so there is no static value
     * to configure — they fall back to VERCEL_URL, which IS the URL being
     * browsed. If neither exists (e.g. local dev with no .env) validation still
     * fails loudly rather than guessing.
     */
    BETTER_AUTH_URL: z
      .string()
      .url()
      .optional()
      .transform(
        (v) =>
          v ??
          (process.env.VERCEL_URL
            ? `https://${process.env.VERCEL_URL}`
            : undefined),
      )
      .pipe(z.string().url("BETTER_AUTH_URL is required outside Vercel")),
    OPENAI_API_KEY: z.string().min(1),
    /**
     * Public self-service sign-up. OFF unless explicitly set to "true", so a
     * misconfigured or forgotten variable fails closed rather than opening
     * registration to the internet. Dev and CI turn it on so the Playwright
     * suite can still bootstrap its own accounts.
     */
    ALLOW_PUBLIC_SIGNUP: z
      .enum(["true", "false"])
      .default("false")
      .transform((v) => v === "true"),
  },
  client: {},
  experimental__runtimeEnv: {},
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});
