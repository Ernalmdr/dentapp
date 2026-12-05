import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { count } from "drizzle-orm";
import { db, schema } from "@/db";

/**
 * Sign-up is open only for the very first account (the clinic owner) unless
 * AUTH_ALLOW_SIGNUP=true. Patient data should not be reachable by anyone who
 * finds the /register page.
 */
async function assertSignupAllowed() {
  if (process.env.AUTH_ALLOW_SIGNUP === "true") return;
  const [{ value }] = await db.select({ value: count() }).from(schema.user);
  if (value > 0) {
    throw new APIError("FORBIDDEN", {
      message: "Yeni hesap oluşturma kapalı. Klinik yöneticinizden davet isteyin.",
    });
  }
}

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  session: {
    expiresIn: 60 * 60 * 12, // 12 hours: a clinic working day
    updateAge: 60 * 60, // refresh at most hourly
  },
  user: {
    additionalFields: {
      title: { type: "string", required: false, defaultValue: "Diş Hekimi" },
      clinicRole: { type: "string", required: false, defaultValue: "Hekim" },
      specialty: { type: "string", required: false },
      phone: { type: "string", required: false },
      clinicName: {
        type: "string",
        required: false,
        defaultValue: "DentaSphere Ağız ve Diş Sağlığı Polikliniği",
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (data) => {
          await assertSignupAllowed();
          return { data };
        },
      },
    },
  },
  // nextCookies must be the last plugin.
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
