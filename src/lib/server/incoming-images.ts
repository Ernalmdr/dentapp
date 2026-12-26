import "server-only";
import { createHash } from "node:crypto";
import { and, asc, count, eq, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { PatientImage } from "@/lib/images";
import { numbersIn, suggestPatient, type IncomingImage } from "@/lib/xray-agents";
import { deleteFiles, saveFile } from "./image-storage";
import { EXTENSIONS, getImage, imageInput, resolveImageOwners, type ImageContentType } from "./images";

const inc = schema.incomingImages;
const p = schema.patients;

export const incomingMeta = z.object({
  fileName: z.string().trim().min(1).transform((v) => v.slice(-300)),
  takenAt: z.iso.date(),
});

const inClinic = (clinicId: string, id: string) => and(eq(inc.clinicId, clinicId), eq(inc.id, id));
const isId = (id: string) => z.uuid().safeParse(id).success;

/**
 * Stores a film that waits for its patient. `isFirst` when nothing else was waiting, so the
 * team is told once per series. Null when the same film is already waiting.
 */
export async function receiveImage(
  { clinicId, agentId }: { clinicId: string; agentId: string },
  meta: z.infer<typeof incomingMeta>,
  file: { body: Buffer; contentType: ImageContentType; size: number },
): Promise<{ isFirst: boolean } | null> {
  const contentHash = createHash("sha256").update(file.body).digest("hex");
  const [[same], [{ waiting }]] = await Promise.all([
    db.select({ id: inc.id }).from(inc).where(and(eq(inc.clinicId, clinicId), eq(inc.contentHash, contentHash))),
    db.select({ waiting: count() }).from(inc).where(eq(inc.clinicId, clinicId)),
  ]);
  if (same) return null;

  const id = crypto.randomUUID();
  const pathname = `clinics/${clinicId}/incoming/${id}.${EXTENSIONS[file.contentType]}`;
  await saveFile(pathname, file.body, file.contentType);
  try {
    const stored = await db
      .insert(inc)
      .values({ id, clinicId, agentId, ...meta, contentHash, pathname, contentType: file.contentType, sizeBytes: file.size })
      .onConflictDoNothing({ target: [inc.clinicId, inc.contentHash] })
      .returning({ id: inc.id });
    if (stored.length === 0) {
      await deleteFiles([pathname]);
      return null;
    }
  } catch (err) {
    await deleteFiles([pathname]);
    throw err;
  }
  return { isFirst: waiting === 0 };
}

/** Oldest first, each with the patient its file name points to. */
export async function listIncoming(clinicId: string): Promise<IncomingImage[]> {
  const rows = await db.select().from(inc).where(eq(inc.clinicId, clinicId)).orderBy(asc(inc.receivedAt), asc(inc.id));
  const numbers = [...new Set(rows.flatMap((r) => numbersIn(r.fileName)))];
  const patients = numbers.length
    ? await db
        .select({ id: p.id, name: sql<string>`${p.firstName} || ' ' || ${p.lastName}`, hsNo: p.hsNo, tcNo: p.tcNo })
        .from(p)
        .where(and(eq(p.clinicId, clinicId), or(inArray(sql`regexp_replace(${p.hsNo}, '\\D', '', 'g')`, numbers), inArray(p.tcNo, numbers))))
    : [];
  return rows.map((r) => ({
    id: r.id,
    fileName: r.fileName,
    takenAt: r.takenAt,
    receivedAt: r.receivedAt.toISOString(),
    src: `/api/incoming-images/${r.id}/file`,
    suggestion: suggestPatient(r.fileName, patients),
  }));
}

export async function incomingPathname(clinicId: string, id: string): Promise<string | null> {
  if (!isId(id)) return null;
  const [row] = await db.select({ pathname: inc.pathname }).from(inc).where(inClinic(clinicId, id));
  return row?.pathname ?? null;
}

/**
 * Moves a film into the patient's archive under the same id. The file itself stays in place.
 * Null when it is gone, e.g. a colleague matched it first.
 */
export async function matchIncoming(clinicId: string, id: string, input: z.infer<typeof imageInput>, userId: string): Promise<PatientImage | null> {
  if (!isId(id)) return null;
  const owners = await resolveImageOwners(clinicId, input, userId);
  const moved = await db.transaction(async (tx) => {
    const [film] = await tx.delete(inc).where(inClinic(clinicId, id)).returning();
    if (!film) return false;
    await tx.insert(schema.patientImages).values({
      id,
      clinicId,
      ...owners,
      type: input.type,
      takenAt: input.takenAt ?? film.takenAt,
      region: input.region,
      notes: input.notes,
      pathname: film.pathname,
      contentType: film.contentType,
      sizeBytes: film.sizeBytes,
      createdBy: userId,
    });
    return true;
  });
  return moved ? getImage(clinicId, id) : null;
}

export async function deleteIncoming(clinicId: string, id: string): Promise<boolean> {
  if (!isId(id)) return false;
  const rows = await db.delete(inc).where(inClinic(clinicId, id)).returning({ pathname: inc.pathname });
  await deleteFiles(rows.map((r) => r.pathname));
  return rows.length > 0;
}
