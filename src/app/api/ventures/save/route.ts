import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { isClerkServerConfigured } from "@/lib/env";
import { createStoredVenture, type SaveVentureInput } from "@/lib/venture-store";

async function resolveUserId(): Promise<string | null> {
  if (!isClerkServerConfigured()) {
    return "demo-user";
  }
  const { userId } = await auth();
  return userId;
}

export async function POST(req: Request) {
  try {
    const userId = await resolveUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const tripData = (await req.json()) as SaveVentureInput;
    const saved = await createStoredVenture(userId, tripData);
    return NextResponse.json({ success: true, id: saved.id, storage: saved.storage });
  } catch (error: unknown) {
    console.error("Save Error:", error);
    const message = error instanceof Error ? error.message : "Unable to save venture";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
