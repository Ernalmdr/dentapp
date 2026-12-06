"use client";

import { useCallback, useEffect, useState } from "react";
import { api, json } from "./api-client";
import type { ConsentForm, ContractRecord } from "./documents";

/** A clinic-wide document list with create and update (PATCH) calls. */
function useDocumentList<T extends { id: string }, Draft, Patch>(url: string) {
  const [items, setItems] = useState<T[]>([]);
  const reload = useCallback(() => api<T[]>(url).then(setItems), [url]);

  useEffect(() => {
    reload().catch(() => {});
  }, [reload]);

  return {
    items,
    create: async (draft: Draft) => {
      const created = await api<T>(url, json("POST", draft));
      await reload();
      return created;
    },
    update: async (id: string, patch: Patch) => {
      const updated = await api<T>(`${url}/${id}`, json("PATCH", patch));
      await reload();
      return updated;
    },
  };
}

export type ConsentDraft = Pick<ConsentForm, "patientId" | "dentistId" | "treatmentType" | "treatmentCategory" | "riskLevel" | "notes">;
export type ConsentPatch =
  | { status: "İmzalandı"; signatureType: NonNullable<ConsentForm["signatureType"]> }
  | { status: "Bekliyor" | "İptal Edildi" };

export const useConsentForms = () => useDocumentList<ConsentForm, ConsentDraft, ConsentPatch>("/api/consent-forms");

export type ContractDraft = Pick<
  ContractRecord,
  "patientId" | "dentistId" | "contractType" | "treatmentScope" | "totalAmount" | "downPayment" | "installmentCount" | "warrantyPeriod" | "notes"
>;
export type ContractPatch = { status: ContractRecord["status"]; isSignedDigitally?: boolean };

export const useContracts = () => useDocumentList<ContractRecord, ContractDraft, ContractPatch>("/api/contracts");
