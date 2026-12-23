import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { auditQuery, listAuditLog } from "@/lib/server/audit";

// Ayarlar > Güvenlik > Erişim Kayıtları: clinic owner and admins only (settings area).
export const GET = withClinic("settings", async (req, { clinicId }) => {
  const query = auditQuery.parse(Object.fromEntries(new URL(req.url).searchParams));
  return NextResponse.json(await listAuditLog(clinicId, query));
});
