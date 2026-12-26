"use client";

import { api, json } from "./api-client";
import type { PatientTreatmentStatus } from "./patient-treatment-status";
import type { ToothSurface } from "./teeth";
import { useResource } from "./use-resource";

// Shapes returned by /api/patients/[id]/... (see src/lib/server/*).
export interface PatientTreatmentDto {
  id: string;
  treatmentId?: string;
  name: string;
  toothNo?: number;
  surfaces?: ToothSurface[];
  price: number;
  vatPercent: number;
  status: PatientTreatmentStatus;
  dentistId?: string;
  dentistName?: string;
  notes?: string;
  completedAt?: string;
  createdAt: string;
}

export type PaymentKind = "Tahsilat" | "İade";

export interface PaymentDto {
  id: string;
  number?: string;
  /** Negative for a refund (İade). */
  amount: number;
  method: "Nakit" | "Kredi Kartı" | "Havale/EFT";
  dentistId?: string;
  dentistName?: string;
  paidAt: string;
  notes?: string;
  createdAt: string;
  createdByName?: string;
}

export interface AccountSummaryDto {
  charged: number;
  discount: number;
  paid: number;
  balance: number;
}

const EMPTY_ACCOUNT: [PatientTreatmentDto[], PaymentDto[], AccountSummaryDto] = [[], [], { charged: 0, discount: 0, paid: 0, balance: 0 }];

export { toTrDate } from "./calendar-week";

/** Treatments, payments and balance of one patient, with the actions that change them. */
export function usePatientAccount(patientId: string | undefined) {
  const base = `/api/patients/${patientId}`;
  // Every change reloads all three, so the balance always comes from the server.
  const { data, status, reload, run } = useResource<[PatientTreatmentDto[], PaymentDto[], AccountSummaryDto]>(
    patientId ? [`${base}/treatments`, `${base}/payments`, `${base}/account`] : null,
  );
  const [treatments, payments, summary] = data ?? EMPTY_ACCOUNT;

  return {
    treatments,
    payments,
    summary,
    status,
    reload,
    addTreatment: (body: Record<string, unknown>) =>
      run(api<PatientTreatmentDto>(`${base}/treatments`, json("POST", body))),
    updateTreatment: (id: string, body: Record<string, unknown>) =>
      run(api<PatientTreatmentDto>(`${base}/treatments/${id}`, json("PATCH", body))),
    deleteTreatment: (id: string) => run(api<void>(`${base}/treatments/${id}`, json("DELETE"))),
    addPayment: (body: { kind: PaymentKind; amount: number; method: PaymentDto["method"]; dentistId?: string; paidAt: string; notes?: string }) =>
      run(api<PaymentDto>(`${base}/payments`, json("POST", body))),
    deletePayment: (id: string) => run(api<void>(`${base}/payments/${id}`, json("DELETE"))),
    setDiscount: (discount: number) => run(api<AccountSummaryDto>(`${base}/account`, json("PATCH", { discount }))),
  };
}
