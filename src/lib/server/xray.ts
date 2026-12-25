import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { prepareFilm } from "@/lib/ai/film";
import { XRAY_FINDINGS, compareWithChart, filmTypeOf, type XrayAnalysisDto, type XrayFindingType } from "@/lib/ai/xray";
import type { PatientImage } from "@/lib/images";
import { isDentistMember } from "@/lib/team";
import { TOOTH_SURFACES } from "@/lib/teeth";
import { isSurfaceFinding } from "@/lib/tooth-findings";
import { runXrayTask, xrayModel } from "./ai";
import type { ClinicContext } from "./dal";
import { ConflictError, ForbiddenError } from "./errors";
import { readFile } from "./image-storage";
import { getImage, imagePathname } from "./images";
import { getClinicSetting } from "./settings";
import { findingKey, listToothFindings, removeFindings } from "./tooth-findings";

const a = schema.xrayAnalyses;
const f = schema.xrayFindings;
const chartRows = schema.toothFindings;

/** The newest analysis of an image, or null when it has none. */
async function latestAnalysis(clinicId: string, image: PatientImage): Promise<XrayAnalysisDto | null> {
  const [analysis] = await db
    .select()
    .from(a)
    .where(and(eq(a.clinicId, clinicId), eq(a.imageId, image.id)))
    .orderBy(desc(a.createdAt))
    .limit(1);
  if (!analysis) return null;
  const [rows, chart] = await Promise.all([
    db.select().from(f).where(eq(f.analysisId, analysis.id)).orderBy(desc(f.confidence), f.id),
    listToothFindings(clinicId, image.patientId),
  ]);
  return {
    model: analysis.model,
    createdAt: analysis.createdAt.toISOString(),
    findings: rows.map((row) => {
      const finding = { type: row.type as XrayFindingType, tooth: row.toothNo ?? row.modelToothNo };
      return { id: row.id, ...finding, box: row.box, confidence: row.confidence, decision: row.decision, chart: compareWithChart(finding, chart) };
    }),
  };
}

export async function getXrayAnalysis(clinicId: string, imageId: string): Promise<{ analysis: XrayAnalysisDto | null } | null> {
  const image = await getImage(clinicId, imageId);
  return image && { analysis: await latestAnalysis(clinicId, image) };
}

/** Analyses the film once per model: a second call returns the stored result. Null when there is no such image. */
export async function analyzeImage(clinic: ClinicContext, imageId: string): Promise<{ analysis: XrayAnalysisDto | null } | null> {
  const { clinicId, user } = clinic;
  const image = await getImage(clinicId, imageId);
  if (!image) return null;
  const film = filmTypeOf(image.type);
  if (!film || !(await getClinicSetting(clinicId, "ai")).imageTypes[film]) throw new ConflictError("Bu görüntü türü analize kapalı.");

  const model = xrayModel();
  if (!model) throw new ConflictError("Röntgen analizi henüz bağlı değil.");
  const [done] = await db
    .select({ id: a.id })
    .from(a)
    .where(and(eq(a.clinicId, clinicId), eq(a.imageId, imageId), eq(a.model, model)));
  if (!done) {
    const file = await readFile((await imagePathname(clinicId, imageId))!);
    if (!file || file.notModified) return null;
    const findings = await runXrayTask(clinic, image.type, film, await prepareFilm(await new Response(file.stream).arrayBuffer()));
    const owner = { clinicId, patientId: image.patientId };
    await db.transaction(async (tx) => {
      // Two members may have asked at the same moment; the first answer stays.
      const [row] = await tx.insert(a).values({ ...owner, imageId, model, createdBy: user.id }).onConflictDoNothing().returning({ id: a.id });
      if (row && findings.length) {
        await tx.insert(f).values(findings.map(({ tooth, ...finding }) => ({ ...finding, ...owner, analysisId: row.id, modelToothNo: tooth })));
      }
    });
  }
  return { analysis: await latestAnalysis(clinicId, image) };
}

export const decisionInput = z.discriminatedUnion("decision", [
  z.object({ findingId: z.uuid(), decision: z.literal("approved"), tooth: z.number(), surfaces: z.array(z.enum(TOOTH_SURFACES)).max(5).default([]) }),
  z.object({ findingId: z.uuid(), decision: z.literal("rejected") }),
  /** Takes the decision back. */
  z.object({ findingId: z.uuid(), decision: z.null() }),
]);

async function assertDentist({ clinicId, user }: ClinicContext) {
  const m = schema.member;
  const [member] = await db
    .select({ role: m.role, isDentist: m.isDentist })
    .from(m)
    .where(and(eq(m.organizationId, clinicId), eq(m.userId, user.id)));
  if (!member || !isDentistMember(member.role, member.isDentist)) throw new ForbiddenError("Bulguları yalnızca hekim onaylayabilir.");
}

/**
 * Records the dentist's decision. An approved finding goes to the tooth chart, dated as the film;
 * changing the decision takes back only what this finding had added.
 */
export async function decideFinding(clinic: ClinicContext, imageId: string, input: z.infer<typeof decisionInput>): Promise<{ analysis: XrayAnalysisDto | null } | null> {
  const { clinicId, user } = clinic;
  await assertDentist(clinic);
  const image = await getImage(clinicId, imageId);
  if (!image) return null;

  const found = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ type: f.type, chartedIds: f.chartedIds })
      .from(f)
      .innerJoin(a, eq(a.id, f.analysisId))
      .where(and(eq(f.clinicId, clinicId), eq(f.id, input.findingId), eq(a.imageId, imageId)))
      .for("update", { of: f });
    if (!row) return false;
    await removeFindings(tx, clinicId, image.patientId, row.chartedIds, user.id);

    let chartedIds: string[] = [];
    const toothNo = input.decision === "approved" ? input.tooth : null;
    const { chart: finding } = XRAY_FINDINGS[row.type as XrayFindingType];
    if (input.decision === "approved" && finding) {
      const surfaces = isSurfaceFinding(finding) ? input.surfaces : [null];
      if (!surfaces.length) throw new ConflictError("Dişin yüzeyini seçin.");
      const wanted = z.array(findingKey).parse(surfaces.map((surface) => ({ toothNo, surface, finding })));
      const current = await tx
        .select({ surface: chartRows.surface, removedAt: chartRows.removedAt })
        .from(chartRows)
        .where(and(eq(chartRows.clinicId, clinicId), eq(chartRows.patientId, image.patientId), eq(chartRows.toothNo, input.tooth), eq(chartRows.finding, finding)));
      const add = wanted.filter((w) => !current.some((c) => !c.removedAt && c.surface === w.surface));
      if (add.length) {
        const rows = await tx
          .insert(chartRows)
          .values(add.map((w) => ({ ...w, clinicId, patientId: image.patientId, foundOn: image.takenAt, dentistId: user.id, createdBy: user.id, notes: "Röntgen analizinden onaylandı" })))
          .returning({ id: chartRows.id });
        chartedIds = rows.map((r) => r.id);
      }
    }
    const decided = input.decision ? { decidedBy: user.id, decidedAt: new Date() } : { decidedBy: null, decidedAt: null };
    await tx.update(f).set({ decision: input.decision, toothNo, chartedIds, ...decided }).where(eq(f.id, input.findingId));
    return true;
  });
  return found ? { analysis: await latestAnalysis(clinicId, image) } : null;
}
