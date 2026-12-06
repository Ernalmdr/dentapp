import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { Note } from "@/lib/types";

const n = schema.patientNotes;

export const noteInput = z.object({ content: z.string().trim().min(1).max(10_000) });

const toNote = (row: typeof n.$inferSelect, authorName?: string | null): Note => ({
  id: row.id,
  date: row.createdAt.toISOString(),
  content: row.content,
  authorName: authorName ?? undefined,
});

export async function listNotes(clinicId: string, patientId: string): Promise<Note[]> {
  const rows = await db
    .select({ row: n, authorName: schema.user.name })
    .from(n)
    .leftJoin(schema.user, eq(schema.user.id, n.createdBy))
    .where(and(eq(n.clinicId, clinicId), eq(n.patientId, patientId)))
    .orderBy(desc(n.createdAt));
  return rows.map((r) => toNote(r.row, r.authorName));
}

export async function createNote(clinicId: string, patientId: string, input: z.infer<typeof noteInput>, userId: string): Promise<Note> {
  const [row] = await db.insert(n).values({ clinicId, patientId, content: input.content, createdBy: userId }).returning();
  return toNote(row);
}

const byId = (clinicId: string, patientId: string, id: string) => and(eq(n.clinicId, clinicId), eq(n.patientId, patientId), eq(n.id, id));

export async function updateNote(clinicId: string, patientId: string, id: string, input: z.infer<typeof noteInput>): Promise<Note | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await db.update(n).set({ content: input.content, updatedAt: new Date() }).where(byId(clinicId, patientId, id)).returning();
  return row ? toNote(row) : null;
}

export async function deleteNote(clinicId: string, patientId: string, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const rows = await db.delete(n).where(byId(clinicId, patientId, id)).returning({ id: n.id });
  return rows.length > 0;
}
