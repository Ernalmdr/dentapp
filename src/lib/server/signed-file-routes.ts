import "server-only";
import { NextResponse } from "next/server";
import { DOCUMENT_TYPES } from "@/lib/document-library";
import type { SignableType } from "@/lib/documents";
import { canAccess, onlyAddsConsentPhotos } from "@/lib/permissions";
import { notFound, withClinic } from "./api";
import { ForbiddenError, type ClinicContext } from "./dal";
import { imageResponse } from "./image-response";
import { readImageUpload } from "./images";
import { getClinicSetting } from "./settings";
import { addSignedFile, deleteSignedFile, findDocument, signedFilePathname } from "./signed-files";

// Route handlers shared by consent forms and contracts. Apart from signed-files.ts, because the
// seed script loads that file outside Next.js, where the route helpers cannot run.

const areaOf = (type: SignableType) => DOCUMENT_TYPES.find((t) => t.id === type)!.area;

/** Adding a consent photo may be opened to the secretary; seeing and deleting it stays with the document's area. */
async function requireUpload(type: SignableType, { clinicId, role }: ClinicContext) {
  if (canAccess(role, areaOf(type))) return;
  if (type === "consent" && onlyAddsConsentPhotos(role, await getClinicSetting(clinicId, "access"))) return;
  throw new ForbiddenError();
}

/** POST /api/<documents>/[id]/files: multipart with `file`. */
export const signedFileUpload = (type: SignableType) =>
  withClinic<{ params: Promise<{ id: string }> }>(null, async (req, clinic, { params }) => {
    await requireUpload(type, clinic);
    const { clinicId, user } = clinic;
    const { id } = await params;
    if (!(await findDocument(type, clinicId, id))) return notFound();
    const upload = await readImageUpload(req);
    if ("error" in upload) return NextResponse.json({ error: upload.error }, { status: 400 });
    const file = await addSignedFile(type, clinicId, id, upload.file, user.id);
    return file ? NextResponse.json(file, { status: 201 }) : notFound();
  });

/** GET (streams the photo) and DELETE for /api/<documents>/[id]/files/[fileId]. */
export function signedFileRoutes(type: SignableType) {
  type Ctx = { params: Promise<{ id: string; fileId: string }> };
  return {
    GET: withClinic<Ctx>(areaOf(type), async (req, { clinicId }, { params }) => {
      const { id, fileId } = await params;
      const pathname = await signedFilePathname(type, clinicId, id, fileId);
      return pathname ? imageResponse(req, pathname) : notFound();
    }),
    DELETE: withClinic<Ctx>(areaOf(type), async (_req, { clinicId }, { params }) => {
      const { id, fileId } = await params;
      return (await deleteSignedFile(type, clinicId, id, fileId)) ? new NextResponse(null, { status: 204 }) : notFound();
    }),
  };
}
