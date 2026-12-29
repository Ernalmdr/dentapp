import "server-only";
import { NextResponse } from "next/server";
import { DOCUMENT_TYPES } from "@/lib/document-library";
import type { SignableType } from "@/lib/documents";
import { notFound, withClinic } from "./api";
import { imageResponse } from "./image-response";
import { readImageUpload } from "./images";
import { addSignedFile, deleteSignedFile, findDocument, signedFilePathname } from "./signed-files";

// Route handlers shared by consent forms and contracts. Apart from signed-files.ts, because the
// seed script loads that file outside Next.js, where the route helpers cannot run.

const areaOf = (type: SignableType) => DOCUMENT_TYPES.find((t) => t.id === type)!.area;

/** POST /api/<documents>/[id]/files: multipart with `file`. */
export const signedFileUpload = (type: SignableType) =>
  withClinic<{ params: Promise<{ id: string }> }>(areaOf(type), async (req, { clinicId, user }, { params }) => {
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
