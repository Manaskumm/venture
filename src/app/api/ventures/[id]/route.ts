import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { isClerkServerConfigured } from "@/lib/env";
import { deleteStoredVenture } from "@/lib/venture-store";

async function resolveUserId(): Promise<string | null> {
  if (!isClerkServerConfigured()) {
    return "demo-user";
  }
  const { userId } = await auth();
  return userId;
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await resolveUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const deleted = await deleteStoredVenture(userId, id);
    if (!deleted) {
      return NextResponse.json({ error: "Venture not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Delete Error:", error);
    const message = error instanceof Error ? error.message : "Unable to delete venture";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
