import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { isClerkServerConfigured } from "@/lib/env";

const isProtectedRoute = createRouteMatcher(["/ventures(.*)", "/api/ventures(.*)"]);

const clerkHandler = clerkMiddleware(async (auth, request) => {
  if (isProtectedRoute(request)) {
    await auth.protect();
  }
});

export function proxy(request: NextRequest, event: NextFetchEvent) {
  if (!isClerkServerConfigured()) {
    return NextResponse.next();
  }
  return clerkHandler(request, event);
}

export const config = {
  matcher: ["/ventures(.*)", "/api/ventures(.*)", "/api/chat", "/api/travel/(.*)"],
};
