/** The jobs given to a model. Everything a rule or a calculation can answer stays out of this list. */
export const AI_TASKS = ["guideDraft", "noteSummary", "question", "xray"] as const;
export type AiTask = (typeof AI_TASKS)[number];

export interface AiStatus {
  /** The language model and the X-ray model; null while not connected or the deployment is live. */
  model: string | null;
  xrayModel: string | null;
  /** Tasks the clinic can use now: connected and switched on in Ayarlar > AI Destek. */
  tasks: AiTask[];
  /** Requests this month and how many are allowed. */
  used: number;
  limit: number;
}
