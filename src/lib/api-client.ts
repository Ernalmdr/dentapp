import { isStandalonePage } from "./public-routes";
import { TWO_FACTOR_REQUIRED, TWO_FACTOR_SETUP_PATH } from "./two-factor";

/** A failed API call; `status` lets callers tell "no permission" (403) from other errors. */
export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

// Small fetch wrapper for the app's own JSON API routes (browser only).
export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    // FormData bodies set their own multipart boundary.
    headers: init?.body instanceof FormData ? init.headers : { "Content-Type": "application/json", ...init?.headers },
  }).catch(() => {
    // The browser's own message ("Failed to fetch") is English and says nothing useful.
    throw new Error("Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyiniz.");
  });
  if (res.status === 401) {
    const { pathname, search } = window.location;
    if (!isStandalonePage(pathname)) {
      // Back to the same page after signing in again.
      window.location.href = `/login?reason=expired&next=${encodeURIComponent(pathname + search)}`;
    }
    throw new Error("Oturum açmanız gerekiyor.");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    // Not on standalone pages: an invited member first accepts the invitation, then sets up 2FA.
    if (body.code === TWO_FACTOR_REQUIRED && !isStandalonePage(window.location.pathname)) {
      window.location.href = TWO_FACTOR_SETUP_PATH;
    }
    throw new ApiError(body.error ?? `İstek başarısız (${res.status})`, res.status);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

/** RequestInit for a JSON request: `api(url, json("POST", body))`. */
export const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});
