import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    DATABASE_URL: z.string().url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.string().url(),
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
