import { NextResponse, type NextRequest } from "next/server";

/**
 * Supports the assignment's root API paths (/feed, /swipe, /matches)
 * alongside /api/feed, /api/swipe, /api/matches while preserving
 * browser navigation to the /matches UI route.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/feed") {
    const url = request.nextUrl.clone();
    url.pathname = "/api/feed";
    return NextResponse.rewrite(url);
  }

  if (pathname === "/swipe") {
    const url = request.nextUrl.clone();
    url.pathname = "/api/swipe";
    return NextResponse.rewrite(url);
  }

  if (pathname === "/matches") {
    const accept = request.headers.get("accept") ?? "";
    const isNextNavigation =
      request.headers.has("rsc") ||
      request.headers.has("next-router-state-tree") ||
      request.headers.has("next-router-prefetch");
    const isHtmlNavigation = accept.includes("text/html");

    if (!isHtmlNavigation && !isNextNavigation) {
      const url = request.nextUrl.clone();
      url.pathname = "/api/matches";
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/feed", "/swipe", "/matches"],
};
