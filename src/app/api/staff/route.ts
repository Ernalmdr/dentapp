import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { withUser } from "@/lib/server/api";

// Clinic staff list (shown in the profile modal and sidebar).
export const GET = withUser(async () => {
  const rows = await db
    .select({
      id: schema.user.id,
      name: schema.user.name,
      email: schema.user.email,
      title: schema.user.title,
      clinicRole: schema.user.clinicRole,
      specialty: schema.user.specialty,
      phone: schema.user.phone,
      clinicName: schema.user.clinicName,
    })
    .from(schema.user)
    .orderBy(asc(schema.user.createdAt));
  return NextResponse.json(rows);
});
