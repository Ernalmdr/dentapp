import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { IMAGE_CONTENT_TYPES, IMAGE_TYPES, MAX_IMAGE_BYTES, detectImageType, imageSrc, type PatientImage } from "@/lib/images";
import { ForbiddenError } from "./errors";
import { deleteFiles, saveFile } from "./image-storage";
import { memberInClinic, patientInClinic, todayInClinic } from "./scope";

const img = schema.patientImages;
const p = schema.patients;
const u = schema.user;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

export const imageMeta = z.object({
  type: z.enum(IMAGE_TYPES),
  takenAt: z.iso.date().optional(),
  dentistId: z.string().min(1).optional(),
  region: optionalText(100),
  notes: optionalText(2000),
});
export const imageInput = imageMeta.extend({ patientId: z.uuid() });
export const imageUpdate = imageMeta.partial();

export type ImageContentType = (typeof IMAGE_CONTENT_TYPES)[number];
export const EXTENSIONS: Record<ImageContentType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Checks an uploaded file: not empty, under the size limit, and a browser-viewable image. */
const imageFile = z
  .instanceof(File, { message: "Dosya seçilmedi." })
  .refine((f) => f.size > 0, "Dosya boş.")
  .refine((f) => f.size <= MAX_IMAGE_BYTES, "Dosya en fazla 4 MB olabilir.")
  .refine((f) => (IMAGE_CONTENT_TYPES as readonly string[]).includes(f.type), "Yalnızca JPEG, PNG veya WebP yüklenebilir.")
  .transform((f) => ({ file: f, contentType: f.type as ImageContentType, size: f.size }));

/** Reads a multipart upload: its `file`, checked, and its other filled-in text fields. */
export async function readImageUpload(
  req: Request,
): Promise<{ error: string } | { file: { body: Buffer; contentType: ImageContentType; size: number }; fields: Record<string, unknown> }> {
  const form = await req.formData().catch(() => null);
  if (!form) return { error: "Dosya yüklenemedi: istek multipart/form-data olmalı." };
  const parsed = imageFile.safeParse(form.get("file"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  // Read into memory (at most 4 MB) so the upload has a known length.
  const { file, contentType, size } = parsed.data;
  const body = Buffer.from(await file.arrayBuffer());
  // The declared type comes from the file name; the bytes must match it.
  if (detectImageType(body) !== contentType) return { error: "Dosya içeriği bir JPEG, PNG veya WebP görüntüsü değil." };
  const fields = Object.fromEntries([...form.entries()].filter(([k, v]) => k !== "file" && typeof v === "string" && v !== ""));
  return { file: { body, contentType, size }, fields };
}

const columns = { row: img, firstName: p.firstName, lastName: p.lastName, doctorName: u.name };
type Row = { row: typeof img.$inferSelect; firstName: string; lastName: string; doctorName: string | null };

const toImage = ({ row, firstName, lastName, doctorName }: Row): PatientImage => ({
  id: row.id,
  patientId: row.patientId,
  patientName: `${firstName} ${lastName}`,
  type: row.type as PatientImage["type"],
  takenAt: row.takenAt,
  dentistId: row.dentistId ?? undefined,
  doctorName: doctorName ?? undefined,
  region: row.region ?? undefined,
  notes: row.notes ?? undefined,
  contentType: row.contentType,
  size: row.sizeBytes,
  src: imageSrc(row.id),
});

function selectImages() {
  return db.select(columns).from(img).innerJoin(p, eq(p.id, img.patientId)).leftJoin(u, eq(u.id, img.dentistId));
}

/** Newest first; one patient's images when `patientId` is given. */
export async function listImages(clinicId: string, opts: { patientId?: string; limit?: number } = {}): Promise<PatientImage[]> {
  if (opts.patientId && !z.uuid().safeParse(opts.patientId).success) return [];
  const query = selectImages()
    .where(and(eq(img.clinicId, clinicId), opts.patientId ? eq(img.patientId, opts.patientId) : undefined))
    .orderBy(desc(img.takenAt), desc(img.createdAt));
  const rows = opts.limit ? await query.limit(opts.limit) : await query;
  return rows.map(toImage);
}

export async function getImage(clinicId: string, id: string): Promise<PatientImage | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await selectImages().where(and(eq(img.clinicId, clinicId), eq(img.id, id)));
  return row ? toImage(row) : null;
}

/** The stored file's location, for the streaming route. */
export async function imagePathname(clinicId: string, id: string): Promise<string | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await db.select({ pathname: img.pathname }).from(img).where(and(eq(img.clinicId, clinicId), eq(img.id, id)));
  return row?.pathname ?? null;
}

async function assertDentist(clinicId: string, dentistId: string | undefined) {
  if (dentistId && !(await memberInClinic(clinicId, dentistId))) throw new ForbiddenError("Seçilen hekim bu kliniğin üyesi değil.");
}

/** Checks the patient and the dentist of a new image. The user is the dentist unless another member is chosen. */
export async function resolveImageOwners(clinicId: string, input: { patientId: string; dentistId?: string }, userId: string) {
  if (!(await patientInClinic(clinicId, input.patientId))) throw new ForbiddenError("Hasta bu kliniğe ait değil.");
  const dentistId = input.dentistId ?? userId;
  await assertDentist(clinicId, dentistId);
  return { patientId: input.patientId, dentistId };
}

/** Stores the file in the private store, then records it. */
export async function createImage(
  clinicId: string,
  input: z.infer<typeof imageInput>,
  file: { body: Blob | Buffer; contentType: ImageContentType; size: number },
  userId: string,
): Promise<PatientImage> {
  const owners = await resolveImageOwners(clinicId, input, userId);

  const id = crypto.randomUUID();
  const pathname = `clinics/${clinicId}/patients/${input.patientId}/${id}.${EXTENSIONS[file.contentType]}`;
  await saveFile(pathname, file.body, file.contentType);
  try {
    await db.insert(img).values({
      id,
      clinicId,
      ...owners,
      type: input.type,
      takenAt: input.takenAt ?? todayInClinic(),
      region: input.region,
      notes: input.notes,
      pathname,
      contentType: file.contentType,
      sizeBytes: file.size,
      createdBy: userId,
    });
  } catch (err) {
    await deleteFiles([pathname]);
    throw err;
  }
  return (await getImage(clinicId, id))!;
}

/** Edits the record only; the file itself is never replaced. */
export async function updateImage(clinicId: string, id: string, patch: z.infer<typeof imageUpdate>): Promise<PatientImage | null> {
  if (!z.uuid().safeParse(id).success) return null;
  // Nothing to change: answer like a read (null when the image is not this clinic's).
  if (Object.keys(patch).length === 0) return getImage(clinicId, id);
  await assertDentist(clinicId, patch.dentistId);
  const rows = await db
    .update(img)
    .set(patch)
    .where(and(eq(img.clinicId, clinicId), eq(img.id, id)))
    .returning({ id: img.id });
  return rows.length ? getImage(clinicId, id) : null;
}

export async function deleteImage(clinicId: string, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const rows = await db
    .delete(img)
    .where(and(eq(img.clinicId, clinicId), eq(img.id, id)))
    .returning({ pathname: img.pathname });
  await deleteFiles(rows.map((r) => r.pathname));
  return rows.length > 0;
}

/** Pathnames of a patient's files, read before the patient is deleted (rows cascade, files do not). */
export async function patientImagePathnames(clinicId: string, patientId: string): Promise<string[]> {
  const rows = await db
    .select({ pathname: img.pathname })
    .from(img)
    .where(and(eq(img.clinicId, clinicId), eq(img.patientId, patientId)));
  return rows.map((r) => r.pathname);
}
