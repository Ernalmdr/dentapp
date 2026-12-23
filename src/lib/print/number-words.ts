// Amounts and counts in Turkish words, for receipts and reports.

const ONES = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TENS = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
const SCALES = ["", "bin", "milyon", "milyar"];

function belowThousand(n: number): string[] {
  const hundreds = Math.floor(n / 100);
  const words = hundreds ? [hundreds > 1 ? ONES[hundreds] : "", "yüz"] : [];
  return [...words, TENS[Math.floor((n % 100) / 10)], ONES[n % 10]].filter(Boolean);
}

/** 4500 → "dört bin beş yüz". Whole numbers below one trillion. */
export function numberToWords(value: number): string {
  if (value === 0) return "sıfır";
  const words: string[] = [];
  for (let scale = SCALES.length - 1; scale >= 0; scale--) {
    const group = Math.floor(value / 1000 ** scale) % 1000;
    if (!group) continue;
    // "bin", not "bir bin"
    if (!(scale === 1 && group === 1)) words.push(...belowThousand(group));
    if (SCALES[scale]) words.push(SCALES[scale]);
  }
  return words.join(" ");
}

/** 4500.5 → "Dört bin beş yüz Türk lirası elli kuruş" */
export function amountToWords(amount: number): string {
  const totalKurus = Math.round(amount * 100);
  const lira = Math.floor(totalKurus / 100);
  const kurus = totalKurus % 100;
  const parts = [lira || !kurus ? `${numberToWords(lira)} Türk lirası` : "", kurus ? `${numberToWords(kurus)} kuruş` : ""];
  const text = parts.filter(Boolean).join(" ");
  return text.charAt(0).toLocaleUpperCase("tr-TR") + text.slice(1);
}
