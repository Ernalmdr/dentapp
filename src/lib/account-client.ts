"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api-client";
import { toDayAndTime } from "./calendar-week";
import type { PatientTreatmentStatus } from "./patient-treatment-status";

// Shapes returned by /api/patients/[id]/... (see src/lib/server/*).
export interface PatientTreatmentDto {
  id: string;
  treatmentId?: string;
  name: string;
  toothNo?: number;
  price: number;
  vatPercent: number;
  status: PatientTreatmentStatus;
  dentistId?: string;
  dentistName?: string;
  notes?: string;
  completedAt?: string;
  createdAt: string;
}

export interface PaymentDto {
  id: string;
  amount: number;
  method: "Nakit" | "Kredi Kartı" | "Havale/EFT";
  dentistId?: string;
  dentistName?: string;
  paidAt: string;
  notes?: string;
}

export interface AccountSummaryDto {
  charged: number;
  discount: number;
  paid: number;
  balance: number;
}

const EMPTY_SUMMARY: AccountSummaryDto = { charged: 0, discount: 0, paid: 0, balance: 0 };

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

/** "2026-12-06" or an ISO timestamp (read in clinic time) -> "06.12.2026", the format the pages show. */
export function toTrDate(value: string): string {
  const iso = value.length > 10 ? toDayAndTime(new Date(value)).date : value;
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

/** Treatments, payments and balance of one patient, with the actions that change them. */
export function usePatientAccount(patientId: string | undefined) {
  const base = `/api/patients/${patientId}`;
  const [treatments, setTreatments] = useState<PatientTreatmentDto[]>([]);
  const [payments, setPayments] = useState<PaymentDto[]>([]);
  const [summary, setSummary] = useState<AccountSummaryDto>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(() => {
    if (!patientId) return Promise.resolve();
    return Promise.all([
      api<PatientTreatmentDto[]>(`${base}/treatments`),
      api<PaymentDto[]>(`${base}/payments`),
      api<AccountSummaryDto>(`${base}/account`),
    ])
      .then(([t, p, s]) => {
        setTreatments(t);
        setPayments(p);
        setSummary(s);
      })
      .finally(() => setLoading(false));
  }, [patientId, base]);

  useEffect(() => {
    reload().catch(() => {});
  }, [reload]);

  // Every change reloads, so the balance always comes from the server.
  const run = useCallback(
    async <T,>(request: Promise<T>) => {
      const result = await request;
      await reload();
      return result;
    },
    [reload],
  );

  return {
    treatments,
    payments,
    summary,
    loading,
    reload,
    addTreatment: (body: Record<string, unknown>) =>
      run(api<PatientTreatmentDto>(`${base}/treatments`, json("POST", body))),
    updateTreatment: (id: string, body: Record<string, unknown>) =>
      run(api<PatientTreatmentDto>(`${base}/treatments/${id}`, json("PATCH", body))),
    deleteTreatment: (id: string) => run(api<void>(`${base}/treatments/${id}`, json("DELETE"))),
    addPayment: (body: { amount: number; method: PaymentDto["method"]; dentistId?: string }) =>
      run(api<PaymentDto>(`${base}/payments`, json("POST", body))),
    deletePayment: (id: string) => run(api<void>(`${base}/payments/${id}`, json("DELETE"))),
    setDiscount: (discount: number) => run(api<AccountSummaryDto>(`${base}/account`, json("PATCH", { discount }))),
  };
}
