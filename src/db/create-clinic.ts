/**
 * Opens a new customer clinic. Sign-up is closed (clinics come in through the demo request form),
 * so the operator opens the clinic and invites its owner:
 *
 *   npm run db:create-clinic -- "<klinik adı>" <sahip e-postası>            # dry run
 *   npm run db:create-clinic -- "<klinik adı>" <sahip e-postası> --confirm  # creates and e-mails
 *
 * Creates the clinic with the default treatment catalog and an owner invitation (30 days), e-mails
 * the link (when Brevo is set up) and prints it. The owner opens the link, creates an account,
 * verifies the e-mail and joins as Klinik Sahibi; from then on they invite their own staff.
 * If the invitation expires, delete the empty clinic (db:delete-clinic) and run this again.
 * Needs DATABASE_URL and, for the e-mail, BREVO_API_KEY, EMAIL_FROM and BETTER_AUTH_URL.
 */
import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

/** How long the owner has to accept. Longer than staff invitations: a new customer may take a while. */
const OWNER_INVITATION_DAYS = 30;

async function main() {
  const [rawName, rawEmail, flag] = process.argv.slice(2);
  const name = rawName?.trim();
  const email = rawEmail?.trim().toLowerCase();
  if (!name || !email) throw new Error('Kullanım: npm run db:create-clinic -- "<klinik adı>" <sahip e-postası> [--confirm]');
  const { z } = await import("zod");
  if (!z.email().safeParse(email).success) throw new Error(`Geçersiz e-posta: ${email}`);
  const confirm = flag === "--confirm";

  const { eq } = await import("drizzle-orm");
  const { db, schema } = await import("./index");
  const { clinicSlug } = await import("../lib/clinic-slug");
  const { resetTreatments } = await import("../lib/server/treatments");
  const { appUrl, sendEmail } = await import("../lib/server/email");
  const { invitationEmail } = await import("../lib/email-templates");
  const { invitationPath } = await import("../lib/team");
  const { ROLE_LABELS } = await import("../lib/permissions");
  const { toTrDate } = await import("../lib/calendar-week");
  const { OPERATOR_EMAIL, OPERATOR_NAME } = await import("../lib/operator");

  const slug = clinicSlug(name);
  console.log(`Klinik: ${name} (${slug})`);
  console.log(`Sahip daveti: ${email}, ${OWNER_INVITATION_DAYS} gün geçerli`);
  if (!confirm) {
    console.log("Deneme çalıştırması: hiçbir şey oluşturulmadı. Oluşturmak için --confirm ekleyin.");
    return;
  }

  // Invitations need an inviter account. The operator has one that cannot sign in (no password)
  // and belongs to no clinic; it only shows as the sender of owner invitations.
  await db
    .insert(schema.user)
    .values({ id: randomUUID(), name: OPERATOR_NAME, email: OPERATOR_EMAIL, emailVerified: true })
    .onConflictDoNothing({ target: schema.user.email });
  const [operator] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, OPERATOR_EMAIL));

  const clinicId = randomUUID();
  const invitationId = randomUUID();
  const expiresAt = new Date(Date.now() + OWNER_INVITATION_DAYS * 24 * 60 * 60 * 1000);
  await db.transaction(async (tx) => {
    await tx.insert(schema.organization).values({ id: clinicId, name, slug });
    await tx.insert(schema.invitation).values({ id: invitationId, organizationId: clinicId, email, role: "owner", expiresAt, inviterId: operator.id });
  });
  await resetTreatments(clinicId);

  const link = `${appUrl()}${invitationPath(invitationId)}`;
  const mail = invitationEmail({
    clinicName: name,
    inviterName: OPERATOR_NAME,
    roleLabel: ROLE_LABELS.owner,
    link,
    expiresAt: toTrDate(expiresAt.toISOString()),
  });
  const sent = await sendEmail({ to: { email }, ...mail, tags: ["davet", "yeni-klinik"] });

  console.log("Klinik oluşturuldu.");
  console.log(sent ? "Davet e-postası gönderildi." : "Davet e-postası gönderilemedi; bağlantıyı sahibine kendiniz iletin.");
  console.log(`Davet bağlantısı: ${link}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
