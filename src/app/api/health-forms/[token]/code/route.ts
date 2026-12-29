import { notFound, withErrors } from "@/lib/server/api";
import { sendHealthFormCode } from "@/lib/server/health-form";

type Ctx = { params: Promise<{ token: string }> };

/** Sends the code of a link that came by SMS. The patient asks for it: opening the page alone must not cost an SMS. */
export const POST = withErrors<Ctx>(async (_req, { params }) => ((await sendHealthFormCode((await params).token)) ? new Response(null, { status: 204 }) : notFound()));
