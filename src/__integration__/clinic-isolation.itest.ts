import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq, sql } from "drizzle-orm";

// Every API route, called by a member of another clinic, must neither return nor
// change the demo clinic's data. New routes are picked up automatically; a route
// with an id we cannot map makes the test fail, so it gets covered too.
// Needs a migrated and seeded database: `npm run db:migrate && npm run db:seed && npm run test:db`.

// after() needs a request scope; run the access log write right away instead.
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: (fn: () => unknown) => void fn() }));

const API_DIR = join(process.cwd(), "src/app/api");
const ORIGIN = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
/** Not clinic data: Better Auth itself, the cron (secret), the public invitation preview. */
const SKIPPED = ["auth/[...all]", "cron/daily", "invitations/[id]"];

type Handler = (req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;
type Db = typeof import("@/db");

function routeFiles(dir = API_DIR): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return routeFiles(path);
    return name === "route.ts" ? [relative(API_DIR, dir)] : [];
  });
}

/** Which table a dynamic segment's id comes from, by the folder before it. */
const ID_SOURCES: Record<string, string> = {
  patients: "patients",
  appointments: "appointments",
  invoices: "invoices",
  notes: "patient_notes",
  payments: "payments",
  prescriptions: "prescriptions",
  "patients/treatments": "patient_treatments",
  treatments: "treatments",
  tariffs: "tariffs",
  stock: "stock_items",
  expenses: "expenses",
  "lab-jobs": "lab_jobs",
  images: "patient_images",
  "incoming-images": "incoming_images",
  "xray-agents": "xray_agents",
  "consent-forms": "consent_forms",
  contracts: "contracts",
  files: "signed_files",
  "team/members": "member",
  // Public route opened by a random token; a patient's id must not work in its place.
  "health-forms": "patients",
  // Public page of a clinic, by its slug; any other id must not open it.
  booking: "patients",
  "appointment-requests": "appointment_requests",
};

let db: Db["db"];
let demoClinicId: string;
let cookie: string;
const otherClinicId = randomUUID();
const otherUserId = randomUUID();
// Rows the demo seed may not have; created for the test and removed after it.
const fixtureImageId = randomUUID();
const fixtureTariffId = randomUUID();
const fixtureAgentId = randomUUID();
const fixtureSignedFileId = randomUUID();
const fixtureRequestId = randomUUID();
const demoIds = new Map<string, string>();
let demoPatientNames: string[] = [];

/** A fingerprint of every row the demo clinic owns, across all clinic tables. */
async function demoFingerprint(): Promise<string> {
  const tables = await db.execute<{ table_name: string }>(
    sql`select table_name from information_schema.columns where column_name = 'clinic_id' and table_schema = 'public' order by table_name`,
  );
  const parts: string[] = [];
  for (const { table_name } of tables) {
    const [row] = await db.execute<{ fp: string | null }>(
      sql`select md5(string_agg(t::text, '|' order by t::text)) as fp from ${sql.identifier(table_name)} t where clinic_id = ${demoClinicId}`,
    );
    parts.push(`${table_name}:${row.fp}`);
  }
  return parts.join("\n");
}

beforeAll(async () => {
  ({ db } = await import("@/db"));
  const { schema } = await import("@/db");
  const { DEMO_EMAIL } = await import("@/lib/demo");
  const { hashPassword } = await import("better-auth/crypto");
  const { auth } = await import("@/lib/server/auth");

  const [demoMember] = await db
    .select({ clinicId: schema.member.organizationId, userId: schema.member.userId })
    .from(schema.member)
    .innerJoin(schema.user, eq(schema.user.id, schema.member.userId))
    .where(eq(schema.user.email, DEMO_EMAIL));
  if (!demoMember) throw new Error("Demo clinic not found: run `npm run db:seed` first.");
  demoClinicId = demoMember.clinicId;

  // Images are seeded only when a Blob store is configured; a row without a file is enough here.
  const [image] = await db.select({ id: schema.patientImages.id }).from(schema.patientImages).where(eq(schema.patientImages.clinicId, demoClinicId)).limit(1);
  if (!image) {
    const [patient] = await db.select({ id: schema.patients.id }).from(schema.patients).where(eq(schema.patients.clinicId, demoClinicId)).limit(1);
    await db.insert(schema.patientImages).values({
      id: fixtureImageId,
      clinicId: demoClinicId,
      patientId: patient.id,
      type: "Panoramik",
      takenAt: "2026-01-01",
      pathname: `isolation-test/${fixtureImageId}.png`,
      contentType: "image/png",
      sizeBytes: 1,
    });
  }

  await db.insert(schema.xrayAgents).values({ id: fixtureAgentId, clinicId: demoClinicId, name: "İzolasyon testi", keyHash: fixtureAgentId });
  await db.insert(schema.incomingImages).values({
    clinicId: demoClinicId,
    agentId: fixtureAgentId,
    fileName: "test.png",
    takenAt: "2026-01-01",
    contentHash: fixtureAgentId,
    pathname: `isolation-test/${fixtureAgentId}.png`,
    contentType: "image/png",
    sizeBytes: 1,
  });

  const [form] = await db
    .select({ id: schema.consentForms.id, patientId: schema.consentForms.patientId })
    .from(schema.consentForms)
    .where(eq(schema.consentForms.clinicId, demoClinicId))
    .limit(1);
  await db.insert(schema.signedFiles).values({
    id: fixtureSignedFileId,
    clinicId: demoClinicId,
    patientId: form.patientId,
    consentFormId: form.id,
    pathname: `isolation-test/${fixtureSignedFileId}.png`,
    contentType: "image/png",
    sizeBytes: 1,
  });

  const [tariff] = await db.select({ id: schema.tariffs.id }).from(schema.tariffs).where(eq(schema.tariffs.clinicId, demoClinicId)).limit(1);
  if (!tariff) await db.insert(schema.tariffs).values({ id: fixtureTariffId, clinicId: demoClinicId, name: `İzolasyon testi ${fixtureTariffId.slice(0, 8)}` });

  await db.insert(schema.appointmentRequests).values({
    id: fixtureRequestId,
    clinicId: demoClinicId,
    dentistId: demoMember.userId,
    patientName: "İzolasyon Testi",
    phone: "5551112233",
    treatment: "Kontrol",
    startsAt: new Date("2050-01-03T07:00:00Z"),
    durationMinutes: 30,
  });

  // Members belong to a clinic through organization_id, not clinic_id.
  const [demoMemberRow] = await db.select({ id: schema.member.id }).from(schema.member).where(eq(schema.member.organizationId, demoClinicId)).limit(1);
  demoIds.set("member", demoMemberRow.id);
  for (const table of new Set(Object.values(ID_SOURCES).filter((t) => t !== "member"))) {
    const [row] = await db.execute<{ id: string }>(
      sql`select id::text as id from ${sql.identifier(table)} where clinic_id = ${demoClinicId} limit 1`,
    );
    if (row) demoIds.set(table, row.id);
  }
  const names = await db
    .select({ first: schema.patients.firstName, last: schema.patients.lastName })
    .from(schema.patients)
    .where(eq(schema.patients.clinicId, demoClinicId));
  demoPatientNames = names.map((n) => `${n.first} ${n.last}`);

  // A second clinic whose owner tries to reach the demo clinic's records.
  const email = `izolasyon-${otherUserId.slice(0, 8)}@test.local`;
  const password = "izolasyon-test-1";
  await db.insert(schema.user).values({ id: otherUserId, name: "Başka Klinik", email, emailVerified: true });
  await db.insert(schema.account).values({
    id: randomUUID(),
    accountId: otherUserId,
    providerId: "credential",
    userId: otherUserId,
    password: await hashPassword(password),
  });
  await db.insert(schema.organization).values({ id: otherClinicId, name: "Başka Klinik", slug: `izolasyon-${otherClinicId.slice(0, 8)}` });
  await db.insert(schema.member).values({ id: randomUUID(), organizationId: otherClinicId, userId: otherUserId, role: "owner" });

  const res = await auth.api.signInEmail({
    body: { email, password },
    headers: new Headers({ origin: ORIGIN, "x-forwarded-for": `10.99.${Math.floor(Math.random() * 250)}.1` }),
    asResponse: true,
  });
  if (!res.ok) throw new Error(`Sign-in failed: ${res.status}`);
  cookie = res.headers.get("set-cookie")!.split(";")[0];
  // Marked as set up after signing in (so no code step): the API refuses accounts without 2FA
  // (TWO_FACTOR_REQUIRED) before any clinic check, which would make every call below pass trivially.
  await db.update(schema.user).set({ twoFactorEnabled: true }).where(eq(schema.user.id, otherUserId));

  // The other clinic's owner must reach their own data, or a 401/403 everywhere would hide leaks.
  const { GET } = await import("@/app/api/team/route");
  const own = await GET(new Request(`${ORIGIN}/api/team`, { headers: { cookie } }), undefined as never);
  if (own.status !== 200) throw new Error(`The other clinic cannot read its own team: ${own.status}`);
});

afterAll(async () => {
  if (!db) return;
  const { schema } = await import("@/db");
  await db.delete(schema.organization).where(eq(schema.organization.id, otherClinicId));
  await db.delete(schema.user).where(eq(schema.user.id, otherUserId));
  await db.delete(schema.patientImages).where(eq(schema.patientImages.id, fixtureImageId));
  await db.delete(schema.signedFiles).where(eq(schema.signedFiles.id, fixtureSignedFileId));
  await db.delete(schema.appointmentRequests).where(eq(schema.appointmentRequests.id, fixtureRequestId));
  await db.delete(schema.xrayAgents).where(eq(schema.xrayAgents.id, fixtureAgentId));
  await db.delete(schema.tariffs).where(eq(schema.tariffs.id, fixtureTariffId));
});

/** URL and params for a route folder, with the demo clinic's ids in its dynamic segments. */
function target(route: string): { url: string; params: Record<string, string> } {
  const segments = route.split("/");
  const params: Record<string, string> = {};
  const path = segments.map((segment, i) => {
    const name = /^\[(\w+)\]$/.exec(segment)?.[1];
    if (!name) return segment;
    const parent = segments[i - 1];
    const source = ID_SOURCES[`${segments[0]}/${parent}`] ?? ID_SOURCES[parent];
    if (name === "key") return (params[name] = "klinik"); // settings tab of the caller's own clinic
    if (!source) throw new Error(`No id source for ${route}: add "${parent}" to ID_SOURCES.`);
    const id = demoIds.get(source);
    if (!id) throw new Error(`The demo seed has no ${source} row for ${route}.`);
    return (params[name] = id);
  });
  return { url: `${ORIGIN}/api/${path.join("/")}`, params };
}

describe("klinik izolasyonu", () => {
  const routes = routeFiles().filter((r) => !SKIPPED.includes(r)).sort();

  it("finds the API routes", () => {
    expect(routes.length).toBeGreaterThan(30);
  });

  it("never returns or changes another clinic's data", async () => {
    const before = await demoFingerprint();
    const demoPatientId = demoIds.get("patients")!;
    const failures: string[] = [];

    for (const route of routes) {
      const mod = (await import(/* @vite-ignore */ join(API_DIR, route, "route.ts"))) as Partial<Record<string, Handler>>;
      const { url, params } = target(route);
      const isDemoRecord = Object.keys(params).some((k) => k !== "key");

      for (const method of METHODS) {
        const handler = mod[method];
        if (!handler) continue;
        const body = method === "GET" || method === "DELETE" ? undefined : JSON.stringify({ patientId: demoPatientId });
        const req = new Request(method === "GET" ? `${url}?patientId=${demoPatientId}` : url, {
          method,
          headers: { cookie, origin: ORIGIN, "content-type": "application/json" },
          body,
        });
        const res = await handler(req, { params: Promise.resolve(params) });
        const text = await res.text();
        const where = `${method} /api/${route} -> ${res.status}`;
        if (res.status >= 500) failures.push(`${where}: server error`);

        if (isDemoRecord && res.ok) failures.push(`${where}: another clinic's record was reachable`);
        if (text.includes(demoClinicId) || text.includes(demoPatientId)) failures.push(`${where}: response has a demo clinic id`);
        const leakedName = demoPatientNames.find((n) => text.includes(n));
        if (leakedName) failures.push(`${where}: response has the demo patient "${leakedName}"`);
      }
    }

    expect(failures).toEqual([]);
    expect(await demoFingerprint()).toBe(before);
  });
});
