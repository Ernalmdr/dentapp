import "server-only";
import { NextResponse, after } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import type { ClinicArea } from "@/lib/permissions";
import { patientInClinic } from "./scope";
import { recordAccess } from "./audit";
import { ConflictError, ForbiddenError, TwoFactorRequiredError, UnauthorizedError, requireMember, type ClinicContext } from "./dal";
import { UpstreamError } from "./errors";
import { TWO_FACTOR_REQUIRED } from "@/lib/two-factor";

function toErrorResponse(err: unknown): Response {
  // Let Next.js handle its own control-flow errors (e.g. prerender bailout).
  unstable_rethrow(err);
  if (err instanceof UnauthorizedError) {
    return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
  }
  if (err instanceof TwoFactorRequiredError) {
    return NextResponse.json({ error: err.message, code: TWO_FACTOR_REQUIRED }, { status: 403 });
  }
  if (err instanceof ForbiddenError) {
    return NextResponse.json({ error: err.message }, { status: 403 });
  }
  if (err instanceof ConflictError) {
    return NextResponse.json({ error: err.message }, { status: 409 });
  }
  if (err instanceof UpstreamError) {
    return NextResponse.json({ error: err.message }, { status: 502 });
  }
  if (err instanceof ZodError) {
    return NextResponse.json({ error: "Geçersiz veri.", issues: err.issues }, { status: 400 });
  }
  // Unique violations (e.g. duplicate TC Kimlik No)
  const code = postgresErrorCode(err);
  if (code === "23505") {
    return NextResponse.json({ error: "Bu kayıt zaten mevcut." }, { status: 409 });
  }
  // Foreign key restrict (e.g. deleting a patient who has invoices)
  if (code === "23503") {
    return NextResponse.json({ error: "Bu kayda bağlı kayıtlar olduğu için silinemez." }, { status: 409 });
  }
  console.error(err);
  return NextResponse.json({ error: "Sunucu hatası." }, { status: 500 });
}

/** The Postgres error code (e.g. 23505) anywhere in the error's cause chain; drivers and Drizzle wrap it differently. */
function postgresErrorCode(err: unknown): string | undefined {
  for (let e = err as { code?: unknown; cause?: unknown } | undefined, depth = 0; e && depth < 5; e = e.cause as typeof e, depth++) {
    if (typeof e.code === "string" && /^[0-9A-Z]{5}$/.test(e.code)) return e.code;
  }
  return undefined;
}

/**
 * Wraps a route handler: requires a member of the active clinic (with access
 * to `area` when given), maps errors to JSON responses and records successful
 * writes and patient record reads in the access log.
 */
export function withClinic<Ctx>(
  area: ClinicArea | null,
  handler: (req: Request, clinic: ClinicContext, ctx: Ctx) => Promise<Response>,
) {
  return async (req: Request, ctx: Ctx) => {
    try {
      const clinic = await requireMember(req.headers, area ?? undefined);
      const res = await handler(req, clinic, ctx);
      // Access log (KVKK): written after the response is sent, so it adds no latency.
      if (res.status < 400) after(() => recordAccess(req, clinic));
      return res;
    } catch (err) {
      return toErrorResponse(err);
    }
  };
}

/** Maps errors to JSON responses for public routes, which have no signed-in member. */
export function withErrors<Ctx>(handler: (req: Request, ctx: Ctx) => Promise<Response>) {
  return async (req: Request, ctx: Ctx) => {
    try {
      return await handler(req, ctx);
    } catch (err) {
      return toErrorResponse(err);
    }
  };
}

export const notFound = () => NextResponse.json({ error: "Kayıt bulunamadı." }, { status: 404 });

/**
 * For routes under /api/patients/[id]/...: also checks that the patient belongs
 * to the active clinic (404 otherwise) and passes the resolved params on.
 */
export function withPatient<P extends { id: string }>(
  area: ClinicArea,
  handler: (req: Request, ctx: ClinicContext & { patientId: string }, params: P) => Promise<Response>,
) {
  return withClinic<{ params: Promise<P> }>(area, async (req, clinic, { params }) => {
    const p = await params;
    if (!(await patientInClinic(clinic.clinicId, p.id))) return notFound();
    return handler(req, { ...clinic, patientId: p.id }, p);
  });
}
