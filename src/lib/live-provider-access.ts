import { auth } from "@clerk/nextjs/server";
import { isClerkServerConfigured } from "@/lib/env";

export async function canUseLiveProviders() {
  if (process.env.VENTURE_DEMO_MODE === "1") return false;
  if (process.env.VERCEL !== "1") return true;
  if (!isClerkServerConfigured()) return false;
  const { userId } = await auth();
  return Boolean(userId);
}
