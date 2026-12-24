import type { Supplier } from "./finance";
import type { StockItem } from "./stock";
import { ORDER_DAYS } from "./stock-forecast";

export interface StockOrderLine {
  name: string;
  barcode: string;
  brand: string;
  unit: string;
  quantity: number;
}

export interface StockOrder {
  supplier?: Supplier;
  lines: StockOrderLine[];
  note: string;
}

/**
 * Fills the shelf up to twice the critical level, or to the critical level plus a month of use
 * when that is more; never suggests less than one.
 */
export const suggestedQuantity = ({ quantity, minThreshold, forecast }: Pick<StockItem, "quantity" | "minThreshold" | "forecast">) =>
  Math.max(1, Math.ceil(minThreshold + Math.max(minThreshold, (forecast?.dailyUse ?? 0) * ORDER_DAYS) - quantity));

/** The order as plain text, for an e-mail or a message to the firm. */
export function orderText({ supplier, lines, note }: StockOrder, clinicName: string): string {
  return [
    `Merhaba${supplier?.contactPerson ? ` ${supplier.contactPerson}` : ""},`,
    "",
    "Aşağıdaki malzemeleri sipariş etmek istiyoruz:",
    "",
    ...lines.map((l) => `- ${[l.brand, l.name].filter(Boolean).join(" ")}${l.barcode ? ` (${l.barcode})` : ""}: ${l.quantity} ${l.unit}`),
    ...(note.trim() ? ["", note.trim()] : []),
    "",
    clinicName,
  ].join("\n");
}

/** Opens the person's own mail program with the order written; nothing is sent by the app. */
export const orderMailto = (order: StockOrder, clinicName: string) =>
  `mailto:${order.supplier?.email ?? ""}?subject=${encodeURIComponent(`${clinicName} Malzeme Siparişi`)}&body=${encodeURIComponent(orderText(order, clinicName))}`;
