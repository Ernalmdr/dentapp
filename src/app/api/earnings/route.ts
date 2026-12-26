import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { earningsQuery, getEarnings } from "@/lib/server/earnings";

// ?month=YYYY-MM. Who sees whom is decided in the service: managers everyone, a dentist only themselves.
export const GET = withClinic(null, async (req, clinic) => {
  const { month } = earningsQuery.parse(Object.fromEntries(new URL(req.url).searchParams));
  return NextResponse.json(await getEarnings(clinic, month));
});
