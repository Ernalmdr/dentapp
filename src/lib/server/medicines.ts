import "server-only";
import { z } from "zod";
import { BUILT_IN_MEDICINES, sameMedicine, type Medicine } from "@/lib/medicines";
import { medicineSchema } from "@/lib/settings-schema";
import { ConflictError } from "./errors";
import { getClinicSetting, saveClinicSettings } from "./settings";

// The clinic's own medicines live with its settings, but whoever writes prescriptions may change them.

export const medicineInput = medicineSchema;
export const medicineName = z.object({ name: z.string().min(1).max(200) });

export async function addMedicine(clinicId: string, input: Medicine, userId: string): Promise<Medicine[]> {
  const own = await getClinicSetting(clinicId, "medicines");
  if ([...own, ...BUILT_IN_MEDICINES].some((m) => sameMedicine(m.name, input.name))) {
    throw new ConflictError("Bu ilaç listede zaten var.");
  }
  return saveClinicSettings(clinicId, "medicines", [input, ...own], userId);
}

export async function removeMedicine(clinicId: string, name: string, userId: string): Promise<Medicine[]> {
  const own = await getClinicSetting(clinicId, "medicines");
  return saveClinicSettings(clinicId, "medicines", own.filter((m) => !sameMedicine(m.name, name)), userId);
}
