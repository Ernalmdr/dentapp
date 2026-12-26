/**
 * Deletes a clinic and all of its data at contract end (KVKK: data is deleted once the
 * processing purpose ends). Run by the operator, never from the app, after the clinic has
 * downloaded its export (Ayarlar > Yedekleme ve Veri):
 *
 *   npm run db:delete-clinic -- <clinic slug>            # dry run: shows what would be deleted
 *   npm run db:delete-clinic -- <clinic slug> --confirm  # deletes
 *
 * Deletes the clinic's image files, then the clinic (every clinic table cascades from it),
 * then the accounts that belonged to no other clinic. Needs DATABASE_URL and, when the
 * clinic has images, BLOB_READ_WRITE_TOKEN of the production Blob store.
 */
import { existsSync } from "node:fs";
for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

async function main() {
  const [slug, flag] = process.argv.slice(2);
  if (!slug) throw new Error("Kullanım: npm run db:delete-clinic -- <klinik slug> [--confirm]");
  const confirm = flag === "--confirm";

  const { count, eq, inArray, and, notInArray } = await import("drizzle-orm");
  const { db, schema } = await import("./index");
  const { deleteFiles } = await import("../lib/server/image-storage");
  const s = schema;

  const [clinic] = await db.select().from(s.organization).where(eq(s.organization.slug, slug));
  if (!clinic) throw new Error(`Klinik bulunamadı: ${slug}`);

  const members = await db.select({ userId: s.member.userId }).from(s.member).where(eq(s.member.organizationId, clinic.id));
  const memberIds = members.map((m) => m.userId);
  // Accounts that are members of this clinic only: they have nothing left once it is gone.
  const elsewhere = memberIds.length
    ? await db
        .selectDistinct({ userId: s.member.userId })
        .from(s.member)
        .where(and(inArray(s.member.userId, memberIds), notInArray(s.member.organizationId, [clinic.id])))
    : [];
  const orphanUserIds = memberIds.filter((id) => !elsewhere.some((e) => e.userId === id));

  const files = (
    await Promise.all([s.patientImages, s.incomingImages].map((t) => db.select({ pathname: t.pathname }).from(t).where(eq(t.clinicId, clinic.id))))
  )
    .flat()
    .map((f) => f.pathname);
  const [{ patients }] = await db.select({ patients: count() }).from(s.patients).where(eq(s.patients.clinicId, clinic.id));

  console.log(`Klinik: ${clinic.name} (${clinic.slug}, ${clinic.id})`);
  console.log(`Hasta: ${patients}, görüntü dosyası: ${files.length}, üye: ${memberIds.length}, silinecek hesap: ${orphanUserIds.length}`);
  if (!confirm) {
    console.log("Deneme çalıştırması: hiçbir şey silinmedi. Silmek için --confirm ekleyin.");
    return;
  }
  if (files.length && !process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("Görüntü dosyaları için BLOB_READ_WRITE_TOKEN gerekli; hiçbir şey silinmedi.");
  }

  // Files first: if this fails, the rows still point at them and the run can be repeated.
  for (let i = 0; i < files.length; i += 500) await deleteFiles(files.slice(i, i + 500));
  await db.transaction(async (tx) => {
    await tx.delete(s.organization).where(eq(s.organization.id, clinic.id));
    if (orphanUserIds.length) await tx.delete(s.user).where(inArray(s.user.id, orphanUserIds));
  });
  console.log("Klinik ve tüm verileri silindi.");
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  },
);
