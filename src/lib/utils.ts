import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatCurrency(amount: number, currency = "TRY"): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "decimal",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** "1.384" */
export const formatCount = (value: number): string => value.toLocaleString("tr-TR");

/** "1.842.350 ₺"; kuruş only when there are any. For totals, where ",00" is noise. */
export function formatLira(amount: number): string {
  return `${formatCurrency(amount).replace(/,00$/, "")} ₺`;
}

export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** The number as wa.me expects it: country code first, digits only. Numbers without one are Turkish. */
export function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  if (digits.length === 11 && digits.startsWith("0")) return `9${digits}`;
  return digits.length === 10 ? `90${digits}` : digits;
}

export function formatPhone(phone: string): string {
  return phone.replace(/(\+90)(\d{3})(\d{3})(\d{2})(\d{2})/, "$1 $2 $3 $4 $5");
}
