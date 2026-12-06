// Small fetch wrapper for the app's own JSON API routes (browser only).
export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    // FormData bodies set their own multipart boundary.
    headers: init?.body instanceof FormData ? init.headers : { "Content-Type": "application/json", ...init?.headers },
  });
  if (res.status === 401) {
    const path = window.location.pathname;
    if (!["/login", "/register"].includes(path) && !path.startsWith("/davet/")) window.location.href = "/login";
    throw new Error("Oturum açmanız gerekiyor.");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `İstek başarısız (${res.status})`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

/** RequestInit for a JSON request: `api(url, json("POST", body))`. */
export const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});
