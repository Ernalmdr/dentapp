// Masking of identifiers on printed documents (Kişisel Sağlık Verileri Yönetmeliği m.5/5:
// printouts show no more personal data than their purpose needs). Documents that must carry
// the full number (invoice, medical report) print it unmasked.

/** "12345678950" → "123******50". Empty stays empty; anything that is not 11 digits is fully hidden. */
export function maskTcNo(value: string | null | undefined): string {
  const digits = (value ?? "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.length === 11 ? `${digits.slice(0, 3)}******${digits.slice(-2)}` : "***********";
}

/** "U12345678" → "U1*****78". Short numbers are fully hidden. */
export function maskPassportNo(value: string | null | undefined): string {
  const number = (value ?? "").trim();
  if (!number) return "";
  return number.length > 5 ? `${number.slice(0, 2)}${"*".repeat(number.length - 4)}${number.slice(-2)}` : "*****";
}

/** "0555 123 45 67" or "+90 555 123 45 67" → "0555 *** ** 67". Short or odd numbers are fully hidden. */
export function maskPhone(value: string | null | undefined): string {
  let digits = (value ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 12 && digits.startsWith("90")) digits = `0${digits.slice(2)}`;
  if (digits.length === 10) digits = `0${digits}`;
  return digits.length === 11 ? `${digits.slice(0, 4)} *** ** ${digits.slice(-2)}` : "***";
}
