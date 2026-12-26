import "server-only";
import { notFound } from "./api";
import { readFile } from "./image-storage";

// The browser may keep a copy but must revalidate (and so re-run the route's access check) each time.
const CACHE = "private, no-cache";

/** Streams a private image. The caller must have checked that it belongs to the member's clinic. */
export async function imageResponse(req: Request, pathname: string): Promise<Response> {
  const file = await readFile(pathname, req.headers.get("if-none-match") ?? undefined);
  if (!file) return notFound();
  if (file.notModified) return new Response(null, { status: 304, headers: { ETag: file.etag, "Cache-Control": CACHE } });

  return new Response(file.stream, {
    headers: {
      "Content-Type": file.contentType,
      "X-Content-Type-Options": "nosniff",
      ETag: file.etag,
      "Cache-Control": CACHE,
    },
  });
}
