/** Shared (client + server) stock types. Option lists match the Stok Kartı form. */
import type { StockForecast } from "./stock-forecast";

export const STOCK_CATEGORIES = ["Restoratif", "Anestezi", "Endodonti", "Sarf Malzeme", "Protez", "Cerrahi"] as const;
export const TRACKING_TYPES = ["Normal", "Seri No Takibi", "Parti / Lot Takibi"] as const;
export const ITEM_TYPES = ["Sarf Malzeme", "Tıbbi Cihaz", "İlaç & Anestezi", "El Aleti & Cerrahi", "Laboratuvar Malzemesi"] as const;
export const CONSUMPTION_TYPES = ["Normal", "Hızlı Tüketim", "Tedavi Başına"] as const;
export const STOCK_MOVEMENT_TYPES = ["Giriş", "Çıkış", "Düzeltme"] as const;

export interface UnitConversion {
  purchaseUnit: string;
  usageUnit: string;
  multiplier: number;
}

export interface StockItem {
  id: string;
  // 1. Ürün / Malzeme Bilgileri
  name: string;
  category: (typeof STOCK_CATEGORIES)[number];
  barcode: string;
  brand: string;
  trackingType: (typeof TRACKING_TYPES)[number];
  itemType: (typeof ITEM_TYPES)[number];
  consumptionType: (typeof CONSUMPTION_TYPES)[number];

  // 2. Stok & Fiyatlama
  quantity: number;
  unit: string;
  minThreshold: number;
  /** Derived: quantity at or below minThreshold. */
  status: "Normal" | "Kritik";
  purchasePrice: number;
  taxRate: number;
  currency: string;
  usageUnit: string;
  usagePrice: number;

  // 3. Tedarikçi & Depo
  supplier: string; // firm name (Firmalar)
  shelfLocation: string;
  expiryDate?: string;
  altBarcode?: string;
  lotNo?: string;
  notes?: string;
  unitConversions?: UnitConversion[];

  /** Derived in lists from recent use; missing without enough history. */
  forecast?: StockForecast;
}

export const stockStatus = (quantity: number, minThreshold: number): StockItem["status"] =>
  quantity <= minThreshold ? "Kritik" : "Normal";

/** True when a change takes an item from Normal into Kritik, so the alert goes out once, not on every later use. */
export const becameCritical = (before: { quantity: number; minThreshold: number }, after: { quantity: number; minThreshold: number }) =>
  stockStatus(before.quantity, before.minThreshold) === "Normal" && stockStatus(after.quantity, after.minThreshold) === "Kritik";

/** One change of an item's quantity. */
export interface StockMovement {
  id: string;
  itemId: string;
  itemName: string;
  barcode: string;
  unit: string;
  type: (typeof STOCK_MOVEMENT_TYPES)[number];
  delta: number;
  quantityAfter: number;
  note: string | null;
  userName: string | null;
  createdAt: string;
}

export interface StockMovementList {
  /** Newest first. */
  movements: StockMovement[];
  /** Older ones in the period were left out. */
  hasMore: boolean;
}

/** Periods of the movement history; 1 is today. */
export const MOVEMENT_PERIODS = [
  { days: 1, label: "Bugün" },
  { days: 7, label: "Son 7 Gün" },
  { days: 30, label: "Son 30 Gün" },
  { days: 90, label: "Son 90 Gün" },
  { days: 365, label: "Son 1 Yıl" },
] as const;

/** Stock levels over a period, from newest-first movements: the opening level, then the level after each movement. */
export function stockLevels(movements: StockMovement[]) {
  const oldestFirst = movements.toReversed();
  const opening = oldestFirst.length ? round(oldestFirst[0].quantityAfter - oldestFirst[0].delta) : 0;
  const sum = (sign: 1 | -1) => round(movements.reduce((total, m) => (m.delta * sign > 0 ? total + m.delta : total), 0));
  return { opening, added: sum(1), removed: sum(-1), oldestFirst };
}

/** Quantities have two decimals in the database. */
const round = (value: number) => Math.round(value * 100) / 100;
