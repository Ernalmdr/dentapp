"use client";

import { useCallback, useEffect, useState } from "react";
import { api, json } from "./api-client";
import type { OverduePatient, PaymentPlanDto } from "./payment-plan";

export interface PlanDraft {
  total: number;
  downPayment: number;
  installmentCount: number;
  firstDueDate: string;
  notes?: string;
}

/** The patient's active payment plan; `version` reloads it (e.g. after a payment). */
export function usePaymentPlan(patientId: string | undefined, version: unknown) {
  const [plan, setPlan] = useState<PaymentPlanDto | null>(null);
  const base = `/api/patients/${patientId}/payment-plan`;

  const reload = useCallback(
    () => (patientId ? api<PaymentPlanDto | null>(base).then(setPlan) : Promise.resolve()),
    [base, patientId],
  );

  useEffect(() => {
    reload().catch(() => {});
  }, [reload, version]);

  return {
    plan,
    create: async (draft: PlanDraft) => setPlan(await api<PaymentPlanDto>(base, json("POST", draft))),
    cancel: async () => {
      await api<void>(base, json("DELETE"));
      setPlan(null);
    },
  };
}

/** Makes the patient's plan from a contract (Sözleşmeler page). */
export const createPlanFromContract = (contractId: string) =>
  api<PaymentPlanDto>(`/api/contracts/${contractId}/payment-plan`, json("POST", {}));


/** Patients with an overdue installment (Finans page). */
export function useOverduePayments() {
  const [rows, setRows] = useState<OverduePatient[]>([]);
  useEffect(() => {
    api<OverduePatient[]>("/api/payment-plans/overdue").then(setRows).catch(() => {});
  }, []);
  return rows;
}
