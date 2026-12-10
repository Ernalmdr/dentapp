import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { EXPORT_MODULE_KEYS, exportClinicStream } from "@/lib/server/clinic-export";

/**
 * The clinic's data as a JSON file (Ayarlar > Yedekleme ve Veri). Clinic managers only.
 * ?modules=patients,billing narrows it; without it every module is exported.
 */
export const GET = withClinic("settings", async (req, { clinicId }) => {
  const requested = new URL(req.url).searchParams.get("modules");
  const modules = requested
    ? EXPORT_MODULE_KEYS.filter((m) => requested.split(",").includes(m))
    : [...EXPORT_MODULE_KEYS];
  if (requested && modules.length === 0) return NextResponse.json({ error: "Geçersiz modül." }, { status: 400 });

  const date = new Date().toISOString().slice(0, 10);
  return new Response(exportClinicStream(clinicId, modules), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="klinik-verileri-${date}.json"`,
      "Cache-Control": "no-store",
    },
  });
});
