import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getAuthProviderName } from "./app/_lib/auth/config";

// The local provider (development/test only) needs no middleware: pages read
// the session cookie directly. getAuthProviderName() throws if local auth is
// configured in production.
const middleware =
  getAuthProviderName() === "local"
    ? () => NextResponse.next()
    : clerkMiddleware();

export default middleware;

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
