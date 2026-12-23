"use client";

import type { PaymentMethod } from "./finance";
import { useClinicSettings } from "./settings-client";
import { DEFAULT_SETTINGS, type BillingSettings } from "./settings-types";

const METHOD_KEYS: [keyof BillingSettings["paymentMethods"], PaymentMethod][] = [
  ["cash", "Nakit"],
  ["card", "Kredi Kartı"],
  ["bankTransfer", "Havale/EFT"],
];

/** Patient payment methods turned on in Ayarlar > Fatura ve Ödeme (all of them if none is on). */
export function enabledPaymentMethods(methods: BillingSettings["paymentMethods"]): PaymentMethod[] {
  const enabled = METHOD_KEYS.filter(([key]) => methods[key]).map(([, method]) => method);
  return enabled.length > 0 ? enabled : METHOD_KEYS.map(([, method]) => method);
}

/** "%10" -> 10; falls back when the text has no number. */
export function percentFrom(text: string, fallback: number): number {
  const n = parseInt(text.replace("%", ""), 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

/** Billing defaults from the clinic settings. */
export function useBillingSettings() {
  const { settings } = useClinicSettings();
  const billing = settings?.billing ?? DEFAULT_SETTINGS.billing;
  return {
    paymentMethods: enabledPaymentMethods(billing.paymentMethods),
    invoiceType: billing.invoiceType,
    defaultVat: percentFrom(billing.defaultVat, 10),
  };
}
