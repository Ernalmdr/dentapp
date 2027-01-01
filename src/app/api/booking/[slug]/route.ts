import { NextResponse } from "next/server";
import { bookingInput } from "@/lib/booking";
import { onlineRequestMessage } from "@/lib/notification-events";
import { notFound, withErrors } from "@/lib/server/api";
import { clientIp } from "@/lib/server/audit";
import { getBookingInfo, requestBooking } from "@/lib/server/booking";
import { notifyAfterResponse } from "@/lib/server/notifications";

// Public: patients ask for an appointment without an account. Shows only the clinic's name, contact,
// dentists and kinds of visit, and only when the clinic turned online booking on.
type Ctx = { params: Promise<{ slug: string }> };

export const GET = withErrors<Ctx>(async (_req, { params }) => {
  const info = await getBookingInfo((await params).slug);
  return info ? NextResponse.json(info) : notFound();
});

export const POST = withErrors<Ctx>(async (req, { params }) => {
  const input = bookingInput.parse(await req.json());
  // A bot filled in the hidden field: answer as if it worked, so it learns nothing.
  if (input.website) return new Response(null, { status: 204 });
  const saved = await requestBooking((await params).slug, input, clientIp(req) ?? "unknown");
  if (!saved) return notFound();
  const { clinicId, ...request } = saved;
  notifyAfterResponse(clinicId, onlineRequestMessage(request));
  return new Response(null, { status: 204 });
});
