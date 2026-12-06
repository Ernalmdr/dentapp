import { NextResponse } from "next/server";
import { z } from "zod";
import { withClinic } from "@/lib/server/api";
import { listAuditLog } from "@/lib/server/audit";

const query = z.object({ before: z.iso.datetime().optional(), patientId: z.uuid().optional() });

// Ayarlar > Güvenlik > Erişim Kayıtları: clinic owner and admins only (settings area).
export const GET = withClinic("settings", async (req, { clinicId }) => {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const { before, patientId } = query.parse(params);
  return NextResponse.json(await listAuditLog(clinicId, { before: before ? new Date(before) : undefined, patientId }));
});
