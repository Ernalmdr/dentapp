"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api-client";

// Shapes returned by /api/patients/[id]/invoices (see src/lib/server/invoices.ts).
export interface BillableTreatmentDto {
  id: string;
  name: string;
  toothNo?: number;
  price: number;
  vatPercent: number;
  dentistName?: string;
  createdAt: string;
}

export interface InvoiceLineDto {
  id: string;
  patientTreatmentId?: string;
  description: string;
  toothNo?: number;
  gross: number;
  discountPercent: number;
  discount: number;
  net: number;
  vatPercent: number;
  vat: number;
  withholdingPercent: number;
  withholding: number;
  total: number;
}

export interface InvoiceBuyerDto {
  invoiceType?: string;
  buyerName: string;
  buyerAddress?: string;
  buyerCity?: string;
  buyerDistrict?: string;
  buyerCountry?: string;
  buyerTaxOffice?: string;
  buyerTaxNo?: string;
  buyerEmail?: string;
}

export interface InvoiceDto extends InvoiceBuyerDto {
  id: string;
  number: string;
  status: "Kesildi" | "İptal";
  issuedAt: string;
  total: number;
  items: InvoiceLineDto[];
}

export type NewInvoice = InvoiceBuyerDto & {
  issuedAt?: string;
  items: { patientTreatmentId: string; discountPercent?: number; withholdingPercent?: number }[];
};

/** A patient's invoices (newest first) and the treatments still waiting to be invoiced. */
export function usePatientInvoices(patientId: string | undefined) {
  const base = `/api/patients/${patientId}/invoices`;
  const [invoices, setInvoices] = useState<InvoiceDto[]>([]);
  const [billable, setBillable] = useState<BillableTreatmentDto[]>([]);

  const reload = useCallback(() => {
    if (!patientId) return Promise.resolve();
    return Promise.all([api<InvoiceDto[]>(base), api<BillableTreatmentDto[]>(`${base}/billable`)]).then(([i, b]) => {
      setInvoices(i);
      setBillable(b);
    });
  }, [patientId, base]);

  useEffect(() => {
    reload().catch(() => {});
  }, [reload]);

  const create = async (body: NewInvoice) => {
    const created = await api<InvoiceDto>(base, { method: "POST", body: JSON.stringify(body) });
    await reload();
    return created;
  };

  return { invoices, billable, reload, create };
}
