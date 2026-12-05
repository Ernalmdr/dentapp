import "server-only";
import { headers } from "next/headers";
import { auth } from "./auth";

/**
 * Data Access Layer: every server read/write of clinic data goes through
 * requireUser() so the session is verified next to the data, not only in proxy.ts.
 */
/** Pass the request's headers from a route handler; omit them in server components. */
export async function getCurrentSession(requestHeaders?: Headers) {
  return auth.api.getSession({ headers: requestHeaders ?? (await headers()) });
}

export class UnauthorizedError extends Error {
  constructor() {
    super("Unauthorized");
  }
}

export async function requireUser(requestHeaders?: Headers) {
  const session = await getCurrentSession(requestHeaders);
  if (!session) throw new UnauthorizedError();
  return session.user;
}
