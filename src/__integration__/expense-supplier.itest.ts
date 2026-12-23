import { eq, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db, schema } from "@/db";
import { DEMO_CLINIC_SLUG_PREFIX } from "@/lib/demo";
import { createExpense, deleteExpense, expenseInput, updateExpense } from "@/lib/server/expenses";

// Gider Kartı writes the firm's card too; a quick entry must not wipe what is stored there.

const FIRM = "Test Firma (boş alan)";
let clinicId: string;
let userId: string;
const expenseIds: string[] = [];

const input = (supplier: Record<string, string>) =>
  expenseInput.parse({
    supplier: { name: FIRM, ...supplier },
    category: "Laboratuvar & Protez",
    expenseDate: "2026-01-05",
    amount: 100,
    vatPercent: 20,
    currency: "TRY",
    method: "Nakit",
    status: "Ödendi",
  });

beforeAll(async () => {
  const [clinic] = await db
    .select({ id: schema.organization.id })
    .from(schema.organization)
    .where(like(schema.organization.slug, `${DEMO_CLINIC_SLUG_PREFIX}%`));
  clinicId = clinic.id;
  const [member] = await db.select({ userId: schema.member.userId }).from(schema.member).where(eq(schema.member.organizationId, clinicId)).limit(1);
  userId = member.userId;
});

afterAll(async () => {
  for (const id of expenseIds) await deleteExpense(clinicId, id);
  await db.delete(schema.suppliers).where(eq(schema.suppliers.name, FIRM));
});

describe("firm details on an expense", () => {
  it("keeps stored details when the form leaves them blank, and updates the filled ones", async () => {
    const first = await createExpense(clinicId, input({ taxNumber: "1234567890", phone: "0212 000 00 00" }), userId);
    expenseIds.push(first.id);

    const second = await createExpense(clinicId, input({ taxNumber: "", phone: "  ", city: "Ankara" }), userId);
    expenseIds.push(second.id);
    expect(second.supplier).toMatchObject({ taxNumber: "1234567890", phone: "0212 000 00 00", city: "Ankara" });

    const edited = await updateExpense(clinicId, second.id, input({ phone: "0212 111 11 11" }));
    expect(edited!.supplier).toMatchObject({ taxNumber: "1234567890", phone: "0212 111 11 11", city: "Ankara" });
  });
});
