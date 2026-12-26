"use client";

import { api, json } from "./api-client";
import type { LabJob, LabJobList } from "./lab-jobs";
import { useResource } from "./use-resource";

const BASE = "/api/lab-jobs";
const NO_JOBS: LabJob[] = [];

export interface LabTripDraft {
  stage: string;
  sentOn: string;
  dueOn: string;
}

export interface LabJobDraft extends LabTripDraft {
  lab: string;
  dentistId: string | null;
  description: string;
  fee?: number | null;
  notes: string | null;
}

export type LabJobPatch = Partial<LabJobDraft & { receivedOn: string | null; completedOn: string | null }>;

/** The clinic's open or finished lab jobs, or all of one patient's; each change reads the list again. */
export function useLabJobs(filter: { patientId?: string; completed?: boolean }) {
  const query = filter.patientId ? `?patientId=${filter.patientId}` : filter.completed ? "?completed=1" : "";
  const { data, status, run } = useResource<[LabJobList]>([BASE + query]);

  return {
    jobs: data?.[0].jobs ?? NO_JOBS,
    showFee: data?.[0].showFee ?? false,
    feeAsExpense: data?.[0].feeAsExpense ?? false,
    status,
    create: (patientId: string, draft: LabJobDraft) => run(api<void>(BASE, json("POST", { patientId, ...draft }))),
    update: (id: string, patch: LabJobPatch) => run(api<void>(`${BASE}/${id}`, json("PATCH", patch))),
    sendAgain: (id: string, trip: LabTripDraft) => run(api<void>(`${BASE}/${id}/shipments`, json("POST", trip))),
    remove: (id: string) => run(api<void>(`${BASE}/${id}`, { method: "DELETE" })),
  };
}

export type LabJobsApi = ReturnType<typeof useLabJobs>;

/** A patient's jobs for a notice beside their appointment; waits while there is no patient. */
export function usePatientLabJobs(patientId: string | undefined): LabJob[] {
  const { data } = useResource<[LabJobList]>(patientId ? [`${BASE}?patientId=${patientId}`] : null);
  return data?.[0].jobs ?? NO_JOBS;
}
