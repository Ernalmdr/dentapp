"use client";

import type { GuideDraft, GuideDraftInput } from "./ai/guide-draft";
import type { ReadQuestion } from "./ai/question";
import type { AiStatus, AiTask } from "./ai/tasks";
import { api, json } from "./api-client";
import type { NoteSummary } from "./server/ai-tasks";
import { useResource } from "./use-resource";

/** Which model is connected and what the clinic may use; every AI control stays hidden until this says so. */
export function useAiStatus() {
  const { data, status, reload } = useResource<[AiStatus]>(["/api/ai"]);
  const ai = data?.[0];
  return { ai, status, reload, can: (task: AiTask) => ai?.tasks.includes(task) ?? false };
}

export const draftGuide = (input: GuideDraftInput) => api<GuideDraft>("/api/ai/guide-draft", json("POST", input));
export const summarizeNotes = (patientId: string) => api<NoteSummary>(`/api/patients/${patientId}/notes/summary`, json("POST"));
export const readQuestion = (text: string) => api<{ question: ReadQuestion | null }>("/api/ai/question", json("POST", { text })).then((r) => r.question);
