import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

const PUBLIC_PATHS = ["/login", "/register"];

/**
 * Optimistic check only: redirects visitors without a session cookie to /login.
 * The real check happens in the data layer (src/lib/server/dal.ts).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(getSessionCookie(request));
  const isPublic = PUBLIC_PATHS.includes(pathname);

  // Invitation links work both signed in (accept) and signed out (sign up or sign in first).
  if (pathname.startsWith("/davet/")) return NextResponse.next();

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
