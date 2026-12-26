"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Ban, Printer, Receipt } from "lucide-react";
import { InvoiceDocument } from "@/components/documents/InvoiceDocument";
import { useModal } from "@/components/modals/ModalContext";
import EmptyState from "@/components/ui/EmptyState";
import StatusBadge from "@/components/ui/StatusBadge";
import SuggestInput from "@/components/ui/SuggestInput";
import { primaryButton, softButton } from "@/components/ui/button-styles";
import { toDayAndTime, toTrDate } from "@/lib/calendar-week";
import { PatientGate, useCurrentPatient } from "@/lib/current-patient";
import { lineTotals } from "@/lib/invoice-math";
import { type BillableTreatmentDto, type InvoiceBuyerDto, savedLines, usePatientInvoices } from "@/lib/invoices-client";
import { fromKurus, toKurus } from "@/lib/money";
import { PROVINCES, districtsOf } from "@/lib/provinces";
import type { InvoiceItem, Patient } from "@/lib/types";
import { useBillingSettings } from "@/lib/use-billing-settings";
import { cn, formatCurrency } from "@/lib/utils";
import LoadState from "@/components/ui/LoadState";

const INVOICE_TYPES = ["Eski Tip / Basılı", "E-Fatura", "E-Arşiv Fatura"];

interface LineRates {
  included: boolean;
  discountPercent: number;
  withholdingPercent: number;
}

/** A treatment waiting to be invoiced, as a draft line with VAT-inclusive totals. */
function draftLine(t: BillableTreatmentDto, { discountPercent, withholdingPercent }: LineRates): InvoiceItem {
  const totals = lineTotals({ grossKurus: toKurus(t.price), discountPercent, withholdingPercent, vatPercent: t.vatPercent });
  return {
    id: t.id,
    date: toTrDate(t.createdAt),
    toothNo: t.toothNo ?? 0,
    treatment: t.name,
    dentist: t.dentistName ?? "-",
    amount: t.price,
    discountPercent,
    discount: fromKurus(totals.discountKurus),
    withholdingPercent,
    withholding: fromKurus(totals.withholdingKurus),
    vatPercent: t.vatPercent,
    vat: fromKurus(totals.vatKurus),
    total: fromKurus(totals.totalKurus),
    currency: "TRY",
  };
}

const buyerFromPatient = (p: Patient): Required<Omit<InvoiceBuyerDto, "invoiceType">> => ({
  buyerName: `${p.firstName} ${p.lastName}`,
  buyerAddress: p.address ?? "",
  buyerCity: p.city ?? "",
  buyerDistrict: p.district ?? "",
  buyerCountry: p.country ?? "",
  buyerTaxOffice: "",
  buyerTaxNo: p.tcNo ?? "",
  buyerEmail: p.email ?? "",
});

const field =
  "h-10 w-full min-w-0 rounded-lg border border-neutral-border bg-neutral-white px-3 text-sm text-text-body outline-none transition-colors focus:border-green-800 focus:ring-1 focus:ring-green-800 disabled:bg-neutral-track disabled:text-text-secondary";
const rateField =
  "h-8 w-16 rounded-lg border border-neutral-border bg-neutral-white px-2 text-right text-xs tabular-nums text-text-body outline-none focus:border-green-800 disabled:opacity-50";
const cell = "py-2.5 px-2 text-text-secondary";

export default function PatientFaturaPage() {
  return (
    <PatientGate>
      <PatientInvoice />
    </PatientGate>
  );
}

function PatientInvoice() {
  const { showToast, openPrintDocument, confirm } = useModal();
  const patient = useCurrentPatient();
  const { invoices, billable, status, create, cancel } = usePatientInvoices(patient.id);
  const { invoiceType: defaultType } = useBillingSettings();
  // "?tedaviler=id,id": the treatments ticked on the Hesap tab; without it every one is on the draft.
  const requested = useSearchParams().get("tedaviler")?.split(",");

  // The draft, kept while an issued invoice is looked at.
  const [date, setDate] = useState(() => toDayAndTime(new Date()).date);
  const [pickedType, setType] = useState<string | null>(null);
  const [draftBuyer, setDraftBuyer] = useState(() => buyerFromPatient(patient));
  const [rates, setRates] = useState<Record<string, Partial<LineRates>>>({});
  const [saving, setSaving] = useState(false);

  /** The issued invoice on the screen; empty for the draft. */
  const [openId, setOpenId] = useState("");
  const viewing = invoices.find((i) => i.id === openId);

  const ratesOf = (id: string): LineRates => ({
    included: !requested || requested.includes(id),
    discountPercent: 0,
    withholdingPercent: 0,
    ...rates[id],
  });
  const setRate = (id: string, patch: Partial<LineRates>) => setRates((r) => ({ ...r, [id]: { ...r[id], ...patch } }));

  const rows = viewing ? savedLines(viewing) : billable.map((t) => draftLine(t, ratesOf(t.id)));
  const items = viewing ? rows : rows.filter((r) => ratesOf(r.id).included);
  const total = items.reduce((sum, i) => sum + i.total, 0);

  const buyer: InvoiceBuyerDto = viewing ?? draftBuyer;
  const type = viewing ? (viewing.invoiceType ?? "") : (pickedType ?? defaultType);
  const buyerField = (key: keyof typeof draftBuyer) => ({
    disabled: Boolean(viewing),
    value: buyer[key] ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDraftBuyer((b) => ({ ...b, [key]: e.target.value })),
    className: field,
  });

  const issue = async () => {
    setSaving(true);
    try {
      const created = await create({
        ...draftBuyer,
        issuedAt: date,
        invoiceType: type,
        items: items.map((i) => ({
          patientTreatmentId: i.id,
          discountPercent: i.discountPercent,
          withholdingPercent: i.withholdingPercent,
        })),
      });
      setRates({});
      setOpenId(created.id);
      showToast(`${created.number} numaralı fatura kesildi.`, "success");
    } catch (e) {
      showToast(`Fatura kesilemedi: ${(e as Error).message}`, "error");
    } finally {
      setSaving(false);
    }
  };

  const cancelInvoice = async () => {
    if (!viewing) return;
    const ok = await confirm({
      title: "Fatura İptal Edilsin mi?",
      record: { name: viewing.number },
      description: "Fatura iptal olarak işaretlenir ve numarası yeniden kullanılmaz. İçindeki tedaviler yeniden faturalanabilir.",
      irreversible: true,
      confirmLabel: "Faturayı İptal Et",
    });
    if (!ok) return;
    try {
      await cancel(viewing.id);
      showToast(`${viewing.number} iptal edildi.`, "info");
    } catch (e) {
      showToast(`Fatura iptal edilemedi: ${(e as Error).message}`, "error");
    }
  };

  const print = () =>
    openPrintDocument({
      title: "Fatura / Döküm",
      content: (
        <InvoiceDocument
          patient={patient}
          number={viewing?.number}
          cancelled={viewing?.status === "İptal"}
          date={toTrDate(viewing?.issuedAt ?? date)}
          buyer={{
            name: buyer.buyerName,
            taxNo: buyer.buyerTaxNo ?? "",
            address: [buyer.buyerAddress, buyer.buyerDistrict, buyer.buyerCity].filter(Boolean).join(", "),
          }}
          items={items}
          issuedBy={viewing?.createdByName}
        />
      ),
    });

  if (!status.ready) return <LoadState {...status} title="Faturalar Yüklenemedi" />;

  return (
    <div className="space-y-8 rounded-xl border border-neutral-border bg-neutral-surface p-4 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-border pb-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-serif text-2xl text-text-primary">Fatura</h2>
          {invoices.length > 0 && (
            <select value={openId} onChange={(e) => setOpenId(e.target.value)} aria-label="Fatura seç" className={cn(field, "w-auto")}>
              <option value="">Yeni Fatura</option>
              {invoices.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.number} · {toTrDate(i.issuedAt)} · {formatCurrency(i.total)} TL
                </option>
              ))}
            </select>
          )}
          {viewing?.status === "İptal" && <StatusBadge status="İptal" />}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={print} disabled={items.length === 0} className={cn(softButton, "disabled:opacity-50")}>
            <Printer className="h-4 w-4" />
            Yazdır
          </button>
          {viewing?.status === "Kesildi" && (
            <button
              type="button"
              onClick={cancelInvoice}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-status-danger-text transition-colors hover:bg-status-danger-bg cursor-pointer"
            >
              <Ban className="h-4 w-4" />
              Faturayı İptal Et
            </button>
          )}
          {!viewing && (
            <button
              type="button"
              onClick={issue}
              disabled={saving || items.length === 0 || !draftBuyer.buyerName.trim()}
              className={cn(primaryButton, "disabled:cursor-not-allowed disabled:opacity-50")}
            >
              <Receipt className="h-4 w-4" />
              {saving ? "Kesiliyor..." : "Faturayı Kes"}
            </button>
          )}
        </div>
      </div>

      {viewing && (
        <p className="text-xs text-text-secondary">
          Faturayı Kesen: <span className="font-semibold text-text-primary">{viewing.createdByName ?? "Bilinmiyor"}</span>,{" "}
          {toTrDate(viewing.createdAt)} {toDayAndTime(new Date(viewing.createdAt)).time}
        </p>
      )}

      <div className="grid grid-cols-1 gap-x-8 gap-y-4 lg:grid-cols-2">
        <Labelled label="Tarih">
          <input type="date" disabled={Boolean(viewing)} value={viewing?.issuedAt ?? date} onChange={(e) => setDate(e.target.value)} className={field} />
        </Labelled>
        <Labelled label="Fatura Türü">
          <select disabled={Boolean(viewing)} value={type} onChange={(e) => setType(e.target.value)} className={field}>
            {[...new Set([...INVOICE_TYPES, type])].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Labelled>
        <Labelled label="Alıcı">
          <input type="text" {...buyerField("buyerName")} />
        </Labelled>
        <Labelled label="E-posta">
          <input type="email" {...buyerField("buyerEmail")} />
        </Labelled>
        <Labelled label="Vergi Dairesi">
          <input type="text" {...buyerField("buyerTaxOffice")} />
        </Labelled>
        <Labelled label="Vergi / T.C. Kimlik No">
          <input type="text" inputMode="numeric" {...buyerField("buyerTaxNo")} />
        </Labelled>
        <Labelled label="Adres" className="lg:col-span-2">
          <input type="text" {...buyerField("buyerAddress")} />
        </Labelled>
        <Labelled label="Şehir">
          <SuggestInput
            {...buyerField("buyerCity")}
            suggestions={PROVINCES}
            onChange={(buyerCity) => setDraftBuyer((b) => ({ ...b, buyerCity }))}
          />
        </Labelled>
        <div className="grid grid-cols-2 gap-4">
          <Labelled label="İlçe">
            <SuggestInput
              {...buyerField("buyerDistrict")}
              suggestions={districtsOf(buyer.buyerCity ?? "")}
              onChange={(buyerDistrict) => setDraftBuyer((b) => ({ ...b, buyerDistrict }))}
            />
          </Labelled>
          <Labelled label="Ülke">
            <input type="text" {...buyerField("buyerCountry")} />
          </Labelled>
        </div>
      </div>

      <div className="border-t border-neutral-border pt-6">
        <h3 className="font-serif text-base text-text-primary">Fatura Kalemleri</h3>
        {!viewing && rows.length > 0 && (
          <p className="mt-1 text-xs text-text-secondary">Faturaya girmeyecek tedavinin işaretini kaldırın. İskonto ve stopaj yüzdelerini satırdan yazabilirsiniz.</p>
        )}
        {rows.length === 0 ? (
          <EmptyState
            icon={Receipt}
            message="Faturalanacak Tedavi Yok"
            subMessage="Onaylanan ve henüz faturası kesilmeyen tedaviler burada listelenir."
          />
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-border bg-neutral-track/60 text-text-secondary dark:bg-neutral-track">
                  {!viewing && <th className="w-8 px-2 py-3" />}
                  {["Tarih", "Diş", "Tedavi", "Dişhekimi", "Tutar", "İskonto (%)", "İskonto", "Stopaj (%)", "Stopaj", "KDV (%)", "KDV", "Toplam (TL)"].map((h) => (
                    <th key={h} className="px-2 py-3 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => {
                  const included = Boolean(viewing) || ratesOf(item.id).included;
                  const rate = (key: "discountPercent" | "withholdingPercent", label: string) =>
                    viewing ? (
                      `%${item[key]}`
                    ) : (
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={1}
                        disabled={!included}
                        aria-label={`${item.treatment} ${label}`}
                        value={item[key] || ""}
                        placeholder="0"
                        onChange={(e) => setRate(item.id, { [key]: Math.min(100, Math.max(0, Math.trunc(Number(e.target.value)) || 0)) })}
                        className={rateField}
                      />
                    );
                  return (
                    <tr key={item.id} className={cn("border-b border-neutral-border text-text-body", !included && "opacity-50")}>
                      {!viewing && (
                        <td className="px-2 py-2.5">
                          <input
                            type="checkbox"
                            aria-label={`${item.treatment} faturaya girsin`}
                            checked={included}
                            onChange={(e) => setRate(item.id, { included: e.target.checked })}
                            className="h-4 w-4 accent-green-800 cursor-pointer"
                          />
                        </td>
                      )}
                      <td className={cell}>{item.date}</td>
                      <td className="px-2 py-2.5 font-medium text-text-primary">{item.toothNo || "-"}</td>
                      <td className="px-2 py-2.5">{item.treatment}</td>
                      <td className={cell}>{item.dentist}</td>
                      <td className="px-2 py-2.5">{formatCurrency(item.amount)}</td>
                      <td className={cell}>{rate("discountPercent", "iskonto yüzdesi")}</td>
                      <td className={cell}>{formatCurrency(item.discount)}</td>
                      <td className={cell}>{rate("withholdingPercent", "stopaj yüzdesi")}</td>
                      <td className={cell}>{formatCurrency(item.withholding)}</td>
                      <td className={cell}>%{item.vatPercent}</td>
                      <td className={cell}>{formatCurrency(item.vat)}</td>
                      <td className="px-2 py-2.5 font-bold text-text-primary">{formatCurrency(item.total)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="flex justify-end border-t border-neutral-border pt-6">
        <p className="rounded-xl border border-highlight-price-border bg-highlight-price-bg px-6 py-2.5 font-serif text-base font-bold text-text-primary shadow-2xs">
          Genel Toplam: {formatCurrency(total)} TL
        </p>
      </div>
    </div>
  );
}

function Labelled({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-xs font-medium text-text-secondary">{label}</span>
      {children}
    </label>
  );
}
