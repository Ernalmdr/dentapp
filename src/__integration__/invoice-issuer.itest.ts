import { and, eq, like } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { db, schema } from "@/db";
import { DEMO_CLINIC_SLUG_PREFIX } from "@/lib/demo";
import { listInvoices } from "@/lib/server/invoices";

describe("listInvoices", () => {
  it("tells who issued the invoice and when", async () => {
    const [row] = await db
      .select({ invoice: schema.invoices, issuer: schema.user.name })
      .from(schema.invoices)
      .innerJoin(schema.organization, and(eq(schema.organization.id, schema.invoices.clinicId), like(schema.organization.slug, `${DEMO_CLINIC_SLUG_PREFIX}%`)))
      .innerJoin(schema.user, eq(schema.user.id, schema.invoices.createdBy))
      .limit(1);
    const listed = await listInvoices(row.invoice.clinicId, row.invoice.patientId);
    expect(listed.find((i) => i.id === row.invoice.id)).toMatchObject({
      createdByName: row.issuer,
      createdAt: row.invoice.createdAt.toISOString(),
    });
  });
});
