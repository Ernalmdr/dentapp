import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { sendAppointmentReminders } from "@/lib/server/reminders";

// Called once a day by Vercel Cron (vercel.json), which sends CRON_SECRET as a Bearer token.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  }
  try {
    return NextResponse.json(await sendAppointmentReminders());
  } catch (err) {
    unstable_rethrow(err);
    console.error("[cron] reminders failed:", err);
    return NextResponse.json({ error: "Sunucu hatası." }, { status: 500 });
  }
}
