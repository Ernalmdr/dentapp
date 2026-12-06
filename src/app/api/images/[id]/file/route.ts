import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { readFile } from "@/lib/server/image-storage";
import { imagePathname } from "@/lib/server/images";

// Streams a private image after checking that it belongs to the caller's clinic.
// The browser may keep a copy but must revalidate (and so re-run this check) each time.
const CACHE = "private, no-cache";

export const GET = withClinic<{ params: Promise<{ id: string }> }>("clinical", async (req, { clinicId }, { params }) => {
  const pathname = await imagePathname(clinicId, (await params).id);
  if (!pathname) return notFound();

  const file = await readFile(pathname, req.headers.get("if-none-match") ?? undefined);
  if (!file) return notFound();
  if (file.notModified) return new NextResponse(null, { status: 304, headers: { ETag: file.etag, "Cache-Control": CACHE } });

  return new NextResponse(file.stream, {
    headers: {
      "Content-Type": file.contentType,
      "X-Content-Type-Options": "nosniff",
      ETag: file.etag,
      "Cache-Control": CACHE,
    },
  });
});
