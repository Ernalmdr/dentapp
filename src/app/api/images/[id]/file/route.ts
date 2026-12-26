import { notFound, withClinic } from "@/lib/server/api";
import { imageResponse } from "@/lib/server/image-response";
import { imagePathname } from "@/lib/server/images";

// Streams a private image after checking that it belongs to the caller's clinic.
export const GET = withClinic<{ params: Promise<{ id: string }> }>("clinical", async (req, { clinicId }, { params }) => {
  const pathname = await imagePathname(clinicId, (await params).id);
  return pathname ? imageResponse(req, pathname) : notFound();
});
