import "server-only";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { organization, twoFactor } from "better-auth/plugins";
import { and, asc, count, eq, gt } from "drizzle-orm";
import { db, schema } from "@/db";
import { toTrDate } from "@/lib/calendar-week";
import { IS_LIVE } from "@/lib/app-mode";
import { DEMO_EMAIL, isDemoClinicSlug } from "@/lib/demo";
import { emailVerificationEmail, invitationEmail, passwordResetEmail, twoFactorCodeEmail } from "@/lib/email-templates";
import { clinicSlug } from "@/lib/clinic-slug";
import { ROLE_LABELS, ac, isClinicRole, roles } from "@/lib/permissions";
import { invitationPath } from "@/lib/team";
import { appUrl, emailEnabled, sendEmail } from "./email";
import { resetTreatments } from "./treatments";
import { twoFactorMethod, usesAuthenticatorApp } from "./two-factor-method";

async function hasPendingInvitation(email: string) {
  const [row] = await db
    .select({ id: schema.invitation.id })
    .from(schema.invitation)
    .where(
      and(
        eq(schema.invitation.email, email.toLowerCase()),
        eq(schema.invitation.status, "pending"),
        gt(schema.invitation.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return Boolean(row);
}

async function membershipCount(userId: string) {
  const [{ value }] = await db.select({ value: count() }).from(schema.member).where(eq(schema.member.userId, userId));
  return value;
}

/** Whether someone without an invitation may open an account (see assertSignupAllowed). */
export async function isSignupOpen() {
  if (process.env.AUTH_ALLOW_SIGNUP === "true") return true;
  const [{ value }] = await db.select({ value: count() }).from(schema.user);
  return value === 0;
}

/**
 * Sign-up is open for the very first account (the first clinic owner), for
 * people with a pending clinic invitation, and for everyone only when
 * AUTH_ALLOW_SIGNUP=true. Patient data should not be reachable by anyone who
 * finds the /register page: new clinics are opened by the operator (npm run db:create-clinic).
 */
async function assertSignupAllowed(email: string) {
  if (await hasPendingInvitation(email)) return;
  if (!(await isSignupOpen())) {
    // Not 403: with e-mail verification on, Better Auth turns a 403 here into a fake "check your inbox" reply.
    throw new APIError("BAD_REQUEST", {
      message: "Yeni hesap oluşturma kapalı. Klinik yöneticinizden davet isteyin.",
      code: "SIGNUP_CLOSED",
    });
  }
}

/** Account changes that would lock other visitors out of the shared demo account. */
const DEMO_LOCKED_PATHS = new Set(["/change-password", "/change-email", "/delete-user", "/two-factor/enable"]);

/** How long an e-mailed sign-in code stays valid. */
const TWO_FACTOR_CODE_MINUTES = 5;

/** How long an e-mail verification link stays valid. */
const VERIFY_EMAIL_HOURS = 24;

/** Longest clinic name accepted at sign-up (the clinic can be renamed later). */
const MAX_CLINIC_NAME = 120;

/**
 * Opens the clinic named at sign-up, once the owner's e-mail is verified, so unverified sign-ups
 * never create clinics. Invited staff have no pending name and join their clinic instead.
 */
async function openPendingClinic(user: { id: string; pendingClinicName?: string | null }) {
  const name = user.pendingClinicName?.trim();
  if (!name || (await membershipCount(user.id)) > 0) return;
  await auth.api.createOrganization({ body: { name, slug: clinicSlug(name), userId: user.id } });
  await db.update(schema.user).set({ pendingClinicName: null }).where(eq(schema.user.id, user.id));
}

/** How long a password reset link stays valid. */
const RESET_PASSWORD_MINUTES = 30;

/** Where the reset link in the e-mail points: our own page, which posts the new password. */
const RESET_PASSWORD_PATH = "/sifre-sifirla";

/**
 * Vercel serves each deployment on its own URLs (preview branches, deployment URLs), while
 * BETTER_AUTH_URL names only production. Trust them too, or sign-in fails with "Invalid origin"
 * on previews. Both are Vercel system variables; elsewhere they are unset and nothing is added.
 */
const vercelOrigins = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]
  .filter((host): host is string => Boolean(host))
  .map((host) => `https://${host}`);

export const auth = betterAuth({
  trustedOrigins: vercelOrigins,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      organization: schema.organization,
      member: schema.member,
      invitation: schema.invitation,
      rateLimit: schema.rateLimit,
      twoFactor: schema.twoFactor,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // No session until the address is proven; signing in unverified re-sends the link.
    requireEmailVerification: true,
    resetPasswordTokenExpiresIn: RESET_PASSWORD_MINUTES * 60,
    // A reset signs out every device, in case the old password was stolen.
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, token }, request) => {
      const link = `${appUrl(request)}${RESET_PASSWORD_PATH}?token=${encodeURIComponent(token)}`;
      const mail = passwordResetEmail({ email: user.email, link, validMinutes: RESET_PASSWORD_MINUTES });
      await sendEmail({ to: { email: user.email, name: user.name }, ...mail, tags: ["sifre-sifirlama"] });
    },
  },
  emailVerification: {
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: VERIFY_EMAIL_HOURS * 60 * 60,
    sendVerificationEmail: async ({ user, url }) => {
      // Without Brevo (local, previews) the link goes to the server log so sign-up can still be tested.
      // A live deployment never logs it: it must have e-mail set up.
      if (!emailEnabled() && !IS_LIVE) console.info("[email] Verification link for", user.email, url);
      const mail = emailVerificationEmail({ name: user.name, link: url, validHours: VERIFY_EMAIL_HOURS });
      await sendEmail({ to: { email: user.email, name: user.name }, ...mail, tags: ["eposta-dogrulama"] });
    },
    afterEmailVerification: async (user) => {
      await openPendingClinic(user as { id: string; pendingClinicName?: string | null });
    },
  },
  // Counted in the database: on Vercel each function instance would keep its own in-memory count,
  // so the limit would barely hold. Keys are per client IP and path.
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60 * 60, max: 5 },
      "/request-password-reset": { window: 15 * 60, max: 3 },
      "/reset-password": { window: 15 * 60, max: 5 },
      "/change-password": { window: 15 * 60, max: 5 },
      // Read on every visit to the settings; Better Auth allows only 3 calls in 10 s under /two-factor.
      "/two-factor/status": { window: 60, max: 60 },
      "/two-factor/switch-to-email": { window: 15 * 60, max: 5 },
      "/send-verification-email": { window: 15 * 60, max: 3 },
    },
  },
  session: {
    expiresIn: 60 * 60 * 12, // 12 hours: a clinic working day
    updateAge: 60 * 60, // refresh at most hourly
  },
  user: {
    additionalFields: {
      title: { type: "string", required: false, defaultValue: "Diş Hekimi" },
      specialty: { type: "string", required: false },
      phone: { type: "string", required: false },
      diplomaNo: { type: "string", required: false },
      registrationNo: { type: "string", required: false },
      pendingClinicName: { type: "string", required: false, returned: false },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      // A live deployment has no public demo account, even if an old demo user is still in the database.
      if (IS_LIVE && ctx.path === "/sign-in/email" && String(ctx.body?.email ?? "").toLowerCase() === DEMO_EMAIL) {
        throw new APIError("UNAUTHORIZED", { message: "Invalid email or password", code: "INVALID_EMAIL_OR_PASSWORD" });
      }
      if (ctx.path === "/request-password-reset" && String(ctx.body?.email ?? "").toLowerCase() === DEMO_EMAIL) {
        throw new APIError("FORBIDDEN", { message: "Demo hesabının şifresi sıfırlanamaz." });
      }
      if (!DEMO_LOCKED_PATHS.has(ctx.path)) return;
      const session = await getSessionFromCtx(ctx);
      if (session?.user.email === DEMO_EMAIL) {
        throw new APIError("FORBIDDEN", { message: "Demo hesabının şifresi, e-postası ve giriş doğrulaması değiştirilemez." });
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (data) => {
          await assertSignupAllowed(data.email);
          const pendingClinicName = typeof data.pendingClinicName === "string" ? data.pendingClinicName.trim().slice(0, MAX_CLINIC_NAME) : null;
          return { data: { ...data, pendingClinicName: pendingClinicName || null } };
        },
      },
    },
    session: {
      create: {
        // Open each new session in the user's first clinic, so API calls are scoped from the start.
        before: async (session) => {
          const [first] = await db
            .select({ organizationId: schema.member.organizationId })
            .from(schema.member)
            .where(eq(schema.member.userId, session.userId))
            .orderBy(asc(schema.member.createdAt))
            .limit(1);
          return { data: { ...session, activeOrganizationId: first?.organizationId ?? null } };
        },
      },
    },
  },
  plugins: [
    organization({
      ac,
      roles,
      creatorRole: "owner",
      // A new account may open its own clinic; staff who joined by invitation may not.
      allowUserToCreateOrganization: async (user) => (await membershipCount(user.id)) === 0,
      invitationExpiresIn: 60 * 60 * 24 * 7, // 7 days
      // E-mails the invitation link (when Brevo is set up). The inviter can still copy the link
      // in Ayarlar > Kullanıcılar. The public demo clinic never sends e-mail.
      sendInvitationEmail: async ({ id, email, role, organization, invitation, inviter }, request) => {
        if (isDemoClinicSlug(organization.slug)) return;
        const mail = invitationEmail({
          clinicName: organization.name,
          inviterName: inviter.user.name,
          roleLabel: isClinicRole(role) ? ROLE_LABELS[role] : role,
          link: `${appUrl(request)}${invitationPath(id)}`,
          expiresAt: toTrDate(new Date(invitation.expiresAt).toISOString()),
        });
        await sendEmail({ to: { email }, ...mail, replyTo: { email: inviter.user.email, name: inviter.user.name }, tags: ["davet"] });
      },
      organizationHooks: {
        // New clinics start with the default TDB treatment catalog.
        afterCreateOrganization: async ({ organization }) => {
          await resetTreatments(organization.id);
        },
      },
    }),
    // Every account except the demo must enable 2FA (enforced in dal.ts), with the method the user
    // picks: an authenticator app (TOTP) or a code e-mailed at each sign-in. Both get backup codes.
    // "Trust this device" skips the code on that browser for 30 days.
    twoFactor({
      issuer: "DentaSphere",
      otpOptions: {
        period: TWO_FACTOR_CODE_MINUTES,
        storeOTP: "hashed",
        sendOTP: async ({ user, otp }, ctx) => {
          // At sign-in, someone who chose the app must not be able to fall back to (weaker) e-mail.
          // Once signed in they may ask for a code, to switch to e-mail.
          const session = ctx && (await getSessionFromCtx(ctx));
          if (session?.user.id !== user.id && (await usesAuthenticatorApp(user.id))) return;
          const mail = twoFactorCodeEmail({ code: otp, validMinutes: TWO_FACTOR_CODE_MINUTES });
          await sendEmail({ to: { email: user.email, name: user.name }, ...mail, tags: ["giris-kodu"] });
        },
      },
    }),
    twoFactorMethod((headers, code): Promise<unknown> => auth.api.verifyTwoFactorOTP({ headers, body: { code } })),
    // nextCookies must be the last plugin.
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
