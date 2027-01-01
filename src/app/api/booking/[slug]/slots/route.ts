import { NextResponse } from "next/server";
import { bookingSlotsQuery } from "@/lib/booking";
import { notFound, withErrors } from "@/lib/server/api";
import { getBookingDays } from "@/lib/server/booking";

type Ctx = { params: Promise<{ slug: string }> };

/** Public: free times only, nothing about the appointments that take up the others. */
export const GET = withErrors<Ctx>(async (req, { params }) => {
  const query = bookingSlotsQuery.parse(Object.fromEntries(new URL(req.url).searchParams));
  const days = await getBookingDays((await params).slug, query);
  return days ? NextResponse.json(days) : notFound();
});
