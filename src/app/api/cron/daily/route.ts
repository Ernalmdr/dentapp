import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { notifyLabDelays, notifyOverdueInstallments, purgeOldNotifications, sendDailySummaries } from "@/lib/server/notifications";
import { sendAppointmentReminders, sendHealthForms, sendSmsReminders } from "@/lib/server/reminders";
import { refreshDemoCalendar } from "@/lib/server/demo-calendar";
import { purgePastRequests } from "@/lib/server/booking";
import { purgeAuditLog } from "@/lib/server/audit";

// Called once a day (06:00 UTC = 09:00 clinic time) by Vercel Cron (vercel.json), which sends CRON_SECRET as a Bearer token.
// Patient reminders, health forms for tomorrow's patients without an anamnesis, the daily summary for the team, newly overdue installments, lab work not back for tomorrow's visits, notification cleanup and access log retention (2 years; 1 day in the demo clinic), past booking requests, and moving the demo calendar to this week. One job failing does not stop the others.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  }
  const jobs = { demoCalendar: refreshDemoCalendar, reminders: sendAppointmentReminders, healthForms: sendHealthForms, smsReminders: sendSmsReminders, summaries: sendDailySummaries, overdue: notifyOverdueInstallments, labDelays: notifyLabDelays, purgedNotifications: purgeOldNotifications, purgedAuditLog: purgeAuditLog, purgedRequests: purgePastRequests };
  const result: Record<string, unknown> = {};
  let failed = false;
  for (const [name, job] of Object.entries(jobs)) {
    try {
      result[name] = await job();
    } catch (err) {
      unstable_rethrow(err);
      console.error(`[cron] ${name} failed:`, err);
      result[name] = { error: "Sunucu hatası." };
      failed = true;
    }
  }
  return NextResponse.json(result, { status: failed ? 500 : 200 });
}
