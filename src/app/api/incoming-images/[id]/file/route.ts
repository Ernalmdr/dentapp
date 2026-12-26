import { notFound, withClinic } from "@/lib/server/api";
import { imageResponse } from "@/lib/server/image-response";
import { incomingPathname } from "@/lib/server/incoming-images";

export const GET = withClinic<{ params: Promise<{ id: string }> }>("clinical", async (req, { clinicId }, { params }) => {
  const pathname = await incomingPathname(clinicId, (await params).id);
  return pathname ? imageResponse(req, pathname) : notFound();
});
