"use client";

import { api, json } from "./api-client";
import type { OverduePatient, PaymentPlanDto } from "./payment-plan";
import { useResource } from "./use-resource";

export interface PlanDraft {
  total: number;
  downPayment: number;
  installmentCount: number;
  firstDueDate: string;
  notes?: string;
}

/** The patient's active payment plan; `version` reloads it (e.g. after a payment). */
export function usePaymentPlan(patientId: string | undefined, version: unknown) {
  const base = `/api/patients/${patientId}/payment-plan`;
  const { data, status, run } = useResource<[PaymentPlanDto | null]>(patientId ? [base] : null, version);

  return {
    plan: data?.[0] ?? null,
    status,
    create: (draft: PlanDraft) => run(api<PaymentPlanDto>(base, json("POST", draft))),
    cancel: () => run(api<void>(base, json("DELETE"))),
  };
}

/** Makes the patient's plan from a contract (Sözleşmeler page). */
export const createPlanFromContract = (contractId: string) =>
  api<PaymentPlanDto>(`/api/contracts/${contractId}/payment-plan`, json("POST", {}));

/** Patients with an overdue installment (Finans and Raporlar). */
export function useOverduePayments() {
  const { data, status } = useResource<[OverduePatient[]]>(["/api/payment-plans/overdue"]);
  return { rows: data?.[0] ?? [], status };
}
