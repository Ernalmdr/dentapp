import "server-only";
import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import type { ClinicArea } from "@/lib/permissions";
import { ForbiddenError, UnauthorizedError, requireMember, type ClinicContext } from "./dal";

function toErrorResponse(err: unknown): Response {
  // Let Next.js handle its own control-flow errors (e.g. prerender bailout).
  unstable_rethrow(err);
  if (err instanceof UnauthorizedError) {
    return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
  }
  if (err instanceof ForbiddenError) {
    return NextResponse.json({ error: err.message }, { status: 403 });
  }
  if (err instanceof ZodError) {
    return NextResponse.json({ error: "Geçersiz veri.", issues: err.issues }, { status: 400 });
  }
  // Unique violations (e.g. duplicate TC Kimlik No)
  const code = (err as { code?: string; cause?: { code?: string } }).cause?.code ?? (err as { code?: string }).code;
  if (code === "23505") {
    return NextResponse.json({ error: "Bu kayıt zaten mevcut." }, { status: 409 });
  }
  console.error(err);
  return NextResponse.json({ error: "Sunucu hatası." }, { status: 500 });
}

/**
 * Wraps a route handler: requires a member of the active clinic (with access
 * to `area` when given) and maps errors to JSON responses.
 */
export function withClinic<Ctx>(
  area: ClinicArea | null,
  handler: (req: Request, clinic: ClinicContext, ctx: Ctx) => Promise<Response>,
) {
  return async (req: Request, ctx: Ctx) => {
    try {
      const clinic = await requireMember(req.headers, area ?? undefined);
      return await handler(req, clinic, ctx);
    } catch (err) {
      return toErrorResponse(err);
    }
  };
}

export const notFound = () => NextResponse.json({ error: "Kayıt bulunamadı." }, { status: 404 });
