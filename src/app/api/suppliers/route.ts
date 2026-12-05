import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { listSuppliers } from "@/lib/server/suppliers";

// Firms are read by Finans (billing) and later Stok, so any member may list them.
export const GET = withClinic(null, async (_req, { clinicId }) => NextResponse.json(await listSuppliers(clinicId)));
