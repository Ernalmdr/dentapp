"use client";

import { api, json } from "./api-client";
import type { ConsentForm, ContractRecord } from "./documents";
import { useResource } from "./use-resource";

/** A clinic-wide document list with create and update (PATCH) calls. */
function useDocumentList<T extends { id: string }, Draft, Patch>(url: string) {
  const { data, status, run } = useResource<[T[]]>([url]);

  return {
    items: data?.[0] ?? [],
    status,
    create: (draft: Draft) => run(api<T>(url, json("POST", draft))),
    update: (id: string, patch: Patch) => run(api<T>(`${url}/${id}`, json("PATCH", patch))),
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
