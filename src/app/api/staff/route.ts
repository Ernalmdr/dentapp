import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { withClinic } from "@/lib/server/api";
import { ROLE_LABELS, isClinicRole } from "@/lib/permissions";

// Staff of the active clinic (shown in the profile modal and sidebar).
export const GET = withClinic(null, async (_req, { clinicId }) => {
  const rows = await db
    .select({
      id: schema.user.id,
      name: schema.user.name,
      email: schema.user.email,
      title: schema.user.title,
      specialty: schema.user.specialty,
      phone: schema.user.phone,
      role: schema.member.role,
      clinicName: schema.organization.name,
    })
    .from(schema.member)
    .innerJoin(schema.user, eq(schema.user.id, schema.member.userId))
    .innerJoin(schema.organization, eq(schema.organization.id, schema.member.organizationId))
    .where(eq(schema.member.organizationId, clinicId))
    .orderBy(asc(schema.member.createdAt));

  return NextResponse.json(
    rows.map(({ role, ...r }) => ({ ...r, role, clinicRole: isClinicRole(role) ? ROLE_LABELS[role] : role })),
  );
});
