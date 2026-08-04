import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth";
import { Landing } from "@/components/landing/landing";

/**
 * Public landing page. Signed-in visitors skip it and go straight to their
 * boards, so `/` stays the useful destination once you have an account.
 */
export default async function Home() {
  const session = await getSession();
  if (session) redirect("/boards");

  return <Landing />;
}
