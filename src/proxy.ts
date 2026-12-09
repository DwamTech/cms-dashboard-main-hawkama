import { NextResponse, type NextRequest } from "next/server";

import { isPublicationMediaImageRequest } from "./features/publication-media/image-cache-policy";

import { sessionCookieName } from "./server/cookies/session-cookie";
import { getRoutePolicyDecision } from "./server/routing/route-policy";
import { safeRedirect } from "./server/routing/safe-redirect";

export function proxy(request: NextRequest) {
  const { nextUrl } = request;
  if (nextUrl.pathname === "/_next/image") {
    return isPublicationMediaImageRequest(nextUrl.searchParams.get("url"))
      ? new NextResponse(null, { status: 404, headers: { "Cache-Control": "private, no-store" } })
      : NextResponse.next();
  }
  const privateDonorRoute =
    /^\/dashboard\/donations\/(?:donors|records)(?:\/|$)/.test(
      nextUrl.pathname,
    );
  const privateResponse = (response: NextResponse) => {
    if (privateDonorRoute) {
      response.headers.set("Cache-Control", "private, no-store, max-age=0");
      response.headers.set("Referrer-Policy", "no-referrer");
      response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    }
    return response;
  };
  const decision = getRoutePolicyDecision(
    nextUrl.pathname,
    request.cookies.has(sessionCookieName),
  );

  if (decision.action === "next") {
    return privateResponse(NextResponse.next());
  }

  if (decision.destination === "/dashboard") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  const loginUrl = new URL("/login", request.url);
  const returnTo = safeRedirect(
    privateDonorRoute
      ? nextUrl.pathname
      : `${nextUrl.pathname}${nextUrl.search}`,
    {
      currentPath: "/login",
      fallback: "/dashboard",
    },
  );
  loginUrl.searchParams.set("next", returnTo);

  return privateResponse(NextResponse.redirect(loginUrl));
}

export const config = {
  matcher: ["/_next/image", "/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
