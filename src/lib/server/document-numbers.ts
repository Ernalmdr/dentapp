import "server-only";
import { sql } from "drizzle-orm";
import { schema, type Tx } from "@/db";

/**
 * Next gap-free document number for the clinic, e.g. FT-2026-0001. Must run inside the
 * transaction that inserts the document: the counter row stays locked until it commits.
 */
export async function nextDocumentNumber(tx: Tx, clinicId: string, prefix: string, year: number): Promise<string> {
  const c = schema.documentCounters;
  const [{ last }] = await tx
    .insert(c)
    .values({ clinicId, prefix, year, last: 1 })
    .onConflictDoUpdate({ target: [c.clinicId, c.prefix, c.year], set: { last: sql`${c.last} + 1` } })
    .returning({ last: c.last });
  return `${prefix}-${year}-${String(last).padStart(4, "0")}`;
}
