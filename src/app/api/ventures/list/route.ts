import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { isClerkServerConfigured } from "@/lib/env";
import { listStoredVentures } from "@/lib/venture-store";

async function resolveUserId(): Promise<string | null> {
  if (!isClerkServerConfigured()) {
    return "demo-user";
  }
  const { userId } = await auth();
  return userId;
}

export async function GET() {
  try {
    const userId = await resolveUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const ventures = await listStoredVentures(userId);
    return NextResponse.json(ventures);
  } catch (error: unknown) {
    console.error("List Error:", error);
    const message = error instanceof Error ? error.message : "Unable to load ventures";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
