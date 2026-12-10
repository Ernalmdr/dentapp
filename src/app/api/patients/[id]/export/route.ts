import { NextResponse } from "next/server";
import { withPatient } from "@/lib/server/api";
import { exportPatient } from "@/lib/server/patient-export";

/** KVKK m.11: all of a patient's records as a JSON file. Clinic managers only (settings area). */
export const GET = withPatient("settings", async (_req, { clinicId, patientId }) => {
  const data = await exportPatient(clinicId, patientId);
  if (!data) return NextResponse.json({ error: "Hasta bulunamadı." }, { status: 404 });
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="hasta-${data.hasta.hsNo}-verileri.json"`,
      "Cache-Control": "no-store",
    },
  });
});
