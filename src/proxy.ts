import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { AUTH_PAGES, isOpenPage } from "@/lib/public-routes";

/**
 * Optimistic check only: redirects visitors without a session cookie to /login.
 * The real check happens in the data layer (src/lib/server/dal.ts).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(getSessionCookie(request));
  const isPublic = AUTH_PAGES.includes(pathname);

  if (isOpenPage(pathname)) return NextResponse.next();

  if (!hasSession && !isPublic) {
    const url = new URL("/login", request.url);
    if (pathname !== "/") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (hasSession && isPublic) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Skip API routes (they check the session themselves), Next internals and static files.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|images|.*\\.(?:png|jpg|jpeg|svg|webp|ico|glb|gltf)$).*)"],
};
