"use client";

import { useState } from "react";
import { Copy, Mail, Printer, ShoppingCart, X } from "lucide-react";
import { StockOrderDocument } from "@/components/documents/StockOrderDocument";
import { primaryButton, softButton } from "@/components/ui/button-styles";
import { useAuth } from "@/lib/auth-context";
import type { Supplier } from "@/lib/finance";
import type { StockItem } from "@/lib/stock";
import { orderMailto, orderText, suggestedQuantity, type StockOrder } from "@/lib/stock-order";
import { cn, formatPhone } from "@/lib/utils";
import { useModal } from "./ModalContext";

interface StockOrderModalProps {
  /** What to order; the firm's own items are listed when there is more than one. */
  items: StockItem[];
  suppliers: Supplier[];
  onClose: () => void;
}

const field =
  "w-full rounded-xl border border-neutral-border bg-neutral-white px-3 py-2 text-sm text-text-primary placeholder-text-placeholder outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800";
const label = "mb-1.5 block text-xs font-semibold text-text-primary";
const disabledLook = "disabled:cursor-not-allowed disabled:opacity-50";

/** Prepares an order for one firm. The app does not send it: it opens a mail, copies the text or prints the form. */
export function StockOrderModal({ items, suppliers, onClose }: StockOrderModalProps) {
  const { showToast, openPrintDocument } = useModal();
  const { user } = useAuth();
  const single = items.length === 1;

  const [supplierName, setSupplierName] = useState(items.find((i) => i.supplier)?.supplier ?? "");
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");

  // One order goes to one firm: its items, and the ones no firm is known for.
  const listed = single ? items : items.filter((i) => !i.supplier || i.supplier === supplierName);
  const quantityOf = (item: StockItem) => quantities[item.id] ?? String(suggestedQuantity(item));
  const supplier = suppliers.find((s) => s.name === supplierName);
  const order: StockOrder = {
    supplier,
    note,
    lines: listed
      .map((i) => ({ name: i.name, barcode: i.barcode, brand: i.brand, unit: i.unit, quantity: Number(quantityOf(i)) || 0 }))
      .filter((l) => l.quantity > 0),
  };
  const empty = order.lines.length === 0;
  const phone = supplier?.phone || supplier?.landlinePhone;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(orderText(order, user.clinicName));
      showToast("Sipariş metni kopyalandı.", "success");
    } catch {
      showToast("Metin kopyalanamadı.", "error");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-in fade-in duration-200" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stock-order-title"
        className="flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl border border-neutral-border bg-neutral-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-border px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-status-success-bg text-status-success-text">
              <ShoppingCart className="h-5 w-5" />
            </div>
            <div>
              <h2 id="stock-order-title" className="font-serif text-lg text-text-primary">Sipariş Hazırla</h2>
              <p className="text-xs text-text-secondary">Siparişi firmaya siz iletirsiniz: e-posta, mesaj veya çıktı.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Kapat" className="rounded-lg p-2 text-text-secondary hover:bg-neutral-soft cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-6">
          <div>
            <label htmlFor="stock-order-firm" className={label}>Firma</label>
            <select id="stock-order-firm" value={supplierName} onChange={(e) => setSupplierName(e.target.value)} className={field}>
              <option value="">Firma Seçiniz</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>
            {supplier && (
              <p className="mt-1.5 text-xs text-text-secondary">
                {[supplier.contactPerson, phone && formatPhone(phone), supplier.email].filter(Boolean).join(", ") ||
                  "Bu firmanın telefon ve e-posta bilgisi kayıtlı değil. Finans sayfasındaki Gider Kartı'nda ekleyebilirsiniz."}
              </p>
            )}
          </div>

          <div>
            <p className={label}>Malzemeler</p>
            <ul className="divide-y divide-neutral-border rounded-xl border border-neutral-border bg-neutral-white">
              {listed.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-text-primary">{item.name}</p>
                    <p className="text-xs text-text-secondary">
                      Mevcut {item.quantity} {item.unit}, kritik eşik {item.minThreshold}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      aria-label={`${item.name} sipariş miktarı`}
                      value={quantityOf(item)}
                      onChange={(e) => setQuantities((q) => ({ ...q, [item.id]: e.target.value }))}
                      className={cn(field, "w-20 text-right tabular-nums")}
                    />
                    <span className="w-14 text-xs text-text-secondary">{item.unit}</span>
                  </div>
                </li>
              ))}
              {listed.length === 0 && <li className="px-3 py-4 text-sm text-text-secondary">Bu firmaya ait kritik malzeme yok.</li>}
            </ul>
            {!single && listed.length < items.length && (
              <p className="mt-1.5 text-xs text-text-secondary">Diğer {items.length - listed.length} kritik malzeme başka firmalardan alınıyor.</p>
            )}
          </div>

          <div>
            <label htmlFor="stock-order-note" className={label}>Not</label>
            <textarea
              id="stock-order-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Örn: Teslimatı cuma gününe kadar rica ederiz."
              className={field}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-neutral-border px-6 py-4">
          <button
            type="button"
            disabled={empty}
            onClick={() => openPrintDocument({ title: "Malzeme Sipariş Formu", content: <StockOrderDocument order={order} /> })}
            className={cn(softButton, disabledLook)}
          >
            <Printer className="h-4 w-4" />
            Yazdır
          </button>
          <button type="button" disabled={empty} onClick={copy} className={cn(softButton, disabledLook)}>
            <Copy className="h-4 w-4" />
            Metni Kopyala
          </button>
          <button
            type="button"
            disabled={empty || !supplier?.email}
            title={supplier?.email ? undefined : "Firmanın e-posta adresi kayıtlı değil"}
            onClick={() => window.location.assign(orderMailto(order, user.clinicName))}
            className={cn(primaryButton, disabledLook)}
          >
            <Mail className="h-4 w-4" />
            E-posta Hazırla
          </button>
        </div>
      </div>
    </div>
  );
}
