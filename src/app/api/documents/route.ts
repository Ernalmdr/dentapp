import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { documentQuery, getDocumentLibrary } from "@/lib/server/document-library";

/** Document counts and records for the Belgeler page, limited to the areas the member may see. */
export const GET = withClinic(null, async (req, { clinicId, role }) => {
  const query = documentQuery.parse(Object.fromEntries(new URL(req.url).searchParams));
  return NextResponse.json(await getDocumentLibrary(clinicId, role, query));
});
