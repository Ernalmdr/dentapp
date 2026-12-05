import "server-only";
import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { UnauthorizedError, requireUser } from "./dal";

type User = Awaited<ReturnType<typeof requireUser>>;

/** Wraps a route handler: requires a session and maps errors to JSON responses. */
export function withUser<Ctx>(handler: (req: Request, user: User, ctx: Ctx) => Promise<Response>) {
  return async (req: Request, ctx: Ctx) => {
    try {
      const user = await requireUser(req.headers);
      return await handler(req, user, ctx);
    } catch (err) {
      // Let Next.js handle its own control-flow errors (e.g. prerender bailout).
      unstable_rethrow(err);
      if (err instanceof UnauthorizedError) {
        return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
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
  };
}

export const notFound = () => NextResponse.json({ error: "Kayıt bulunamadı." }, { status: 404 });
