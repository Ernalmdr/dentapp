import "server-only";
import { NextResponse } from "next/server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { DOCUMENT_TYPES } from "@/lib/document-library";
import { PAPER_SIGNATURE, signatureState, type SignableType } from "@/lib/documents";
import { notFound, withClinic } from "./api";
import { ConflictError } from "./errors";
import { imageResponse } from "./image-response";
import { deleteFiles, saveFile } from "./image-storage";
import { EXTENSIONS, readImageUpload, type ImageContentType } from "./images";

// Photos of consent forms and contracts signed on paper.

const sf = schema.signedFiles;
const cf = schema.consentForms;
const ct = schema.contracts;

const DOCUMENTS = {
  consent: { table: cf, link: sf.consentFormId },
  contract: { table: ct, link: sf.contractId },
} as const satisfies Record<SignableType, unknown>;

type Executor = Pick<typeof db, "update">;

/** Select field: ids of the document's photos, oldest first. The query must join another table, so columns are written with their table. */
export const fileIdsOf = (type: SignableType) =>
  sql<string[]>`(select coalesce(json_agg(${sf.id} order by ${sf.createdAt}), '[]'::json) from ${sf} where ${DOCUMENTS[type].link} = ${DOCUMENTS[type].table.id})`;

/** Records the patient's paper signature; only a document still waiting for one changes. */
export async function markSigned(tx: Executor, type: SignableType, clinicId: string, id: string) {
  if (type === "consent") {
    await tx
      .update(cf)
      .set({ status: "İmzalandı", signatureType: PAPER_SIGNATURE, signedAt: new Date() })
      .where(and(eq(cf.clinicId, clinicId), eq(cf.id, id), eq(cf.status, "Bekliyor")));
  } else {
    await tx
      .update(ct)
      .set({ status: "Yürürlükte", signedDigitally: true })
      .where(and(eq(ct.clinicId, clinicId), eq(ct.id, id), eq(ct.status, "Onay Bekliyor")));
  }
}

async function findDocument(type: SignableType, clinicId: string, id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const { table } = DOCUMENTS[type];
  const [row] = await db
    .select({ patientId: table.patientId, status: table.status })
    .from(table)
    .where(and(eq(table.clinicId, clinicId), eq(table.id, id)));
  return row ?? null;
}

/** Stores a photo of the signed paper and marks the document signed. Null when there is no such document. */
export async function addSignedFile(
  type: SignableType,
  clinicId: string,
  documentId: string,
  file: { body: Buffer; contentType: ImageContentType; size: number },
  userId: string,
): Promise<{ id: string } | null> {
  const doc = await findDocument(type, clinicId, documentId);
  if (!doc) return null;
  if (signatureState(doc.status) === "void") throw new ConflictError("İptal edilen belgeye fotoğraf eklenemez.");

  const id = crypto.randomUUID();
  const pathname = `clinics/${clinicId}/patients/${doc.patientId}/signed/${id}.${EXTENSIONS[file.contentType]}`;
  await saveFile(pathname, file.body, file.contentType);
  try {
    await db.transaction(async (tx) => {
      await tx.insert(sf).values({
        id,
        clinicId,
        patientId: doc.patientId,
        [type === "consent" ? "consentFormId" : "contractId"]: documentId,
        pathname,
        contentType: file.contentType,
        sizeBytes: file.size,
        createdBy: userId,
      });
      await markSigned(tx, type, clinicId, documentId);
    });
  } catch (err) {
    await deleteFiles([pathname]);
    throw err;
  }
  return { id };
}

const isFile = (type: SignableType, clinicId: string, documentId: string, fileId: string) =>
  and(eq(sf.clinicId, clinicId), eq(DOCUMENTS[type].link, documentId), eq(sf.id, fileId));

const areIds = (...ids: string[]) => ids.every((id) => z.uuid().safeParse(id).success);

async function signedFilePathname(type: SignableType, clinicId: string, documentId: string, fileId: string): Promise<string | null> {
  if (!areIds(documentId, fileId)) return null;
  const [row] = await db.select({ pathname: sf.pathname }).from(sf).where(isFile(type, clinicId, documentId, fileId));
  return row?.pathname ?? null;
}

/** Deletes a photo. The document stays signed: the paper itself still exists. */
export async function deleteSignedFile(type: SignableType, clinicId: string, documentId: string, fileId: string): Promise<boolean> {
  if (!areIds(documentId, fileId)) return false;
  const rows = await db.delete(sf).where(isFile(type, clinicId, documentId, fileId)).returning({ pathname: sf.pathname });
  await deleteFiles(rows.map((r) => r.pathname));
  return rows.length > 0;
}

/** Pathnames of a patient's photos, read before the patient is deleted (rows cascade, files do not). */
export async function patientSignedPathnames(clinicId: string, patientId: string): Promise<string[]> {
  const rows = await db.select({ pathname: sf.pathname }).from(sf).where(and(eq(sf.clinicId, clinicId), eq(sf.patientId, patientId)));
  return rows.map((r) => r.pathname);
}

/** Which of the patients have a consent form waiting for a signature. */
export async function patientsWithPendingConsent(clinicId: string, patientIds: string[]): Promise<Set<string>> {
  if (patientIds.length === 0) return new Set();
  const rows = await db
    .selectDistinct({ patientId: cf.patientId })
    .from(cf)
    .where(and(eq(cf.clinicId, clinicId), eq(cf.status, "Bekliyor"), inArray(cf.patientId, [...new Set(patientIds)])));
  return new Set(rows.map((r) => r.patientId));
}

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
