/**
 * Reading money amounts typed by people in Turkey.
 *
 * Turkish writes "1.500,50": "." groups thousands and "," marks the decimals. The
 * browser's number input and parseFloat only understand "1500.50", so "1.500,50"
 * used to be read as 1,5 TL. Amount fields use a text input (`amountInputProps`)
 * and `parseAmount` instead.
 */

/** Props for an amount <input>: a text field with the decimal keypad on phones. */
export const amountInputProps = {
  type: "text",
  inputMode: "decimal",
  autoComplete: "off",
  placeholder: "0,00",
} as const;

/** Checks digit groups split by a thousands separator: "1", "500", "000". */
function isGrouped(groups: string[]): boolean {
  return /^\d{1,3}$/.test(groups[0]) && groups.slice(1).every((g) => /^\d{3}$/.test(g));
}

/**
 * Parses an amount such as "1.500,50", "1500,5", "1500.50", "1.500", "₺ 200" or "200 TL".
 * Returns the value rounded to kuruş, or null when the text isn't a number.
 *
 * - With both "." and ",", the one that comes last is the decimal mark ("1,500.50" works too).
 * - A single "," is the decimal mark ("1500,5"); several commas group thousands.
 * - A single "." followed by exactly three digits groups thousands ("1.500" is 1500);
 *   otherwise it is the decimal mark ("99.90"), which is how browsers and old data write it.
 */
export function parseAmount(input: string | number | null | undefined): number | null {
  if (typeof input === "number") return Number.isFinite(input) ? Math.round(input * 100) / 100 : null;
  if (input == null) return null;

  let text = input.replace(/\s| /g, "").replace(/₺|TL$|TRY$/gi, "");
  let sign = 1;
  if (text.startsWith("-")) {
    sign = -1;
    text = text.slice(1);
  }
  if (!/^[\d.,]+$/.test(text) || !/\d/.test(text)) return null;

  const lastDot = text.lastIndexOf(".");
  const lastComma = text.lastIndexOf(",");
  let intPart: string;
  let fracPart = "";

  if (lastDot !== -1 && lastComma !== -1) {
    const decimalMark = lastDot > lastComma ? "." : ",";
    const groupMark = decimalMark === "." ? "," : ".";
    const at = text.lastIndexOf(decimalMark);
    fracPart = text.slice(at + 1);
    const groups = text.slice(0, at).split(groupMark);
    if (groups.some((g) => g.includes(decimalMark)) || !isGrouped(groups)) return null;
    intPart = groups.join("");
  } else if (lastDot !== -1 || lastComma !== -1) {
    const mark = lastDot !== -1 ? "." : ",";
    const parts = text.split(mark);
    const isThousands =
      parts.length > 2 || (mark === "." && parts[1].length === 3 && parts[0] !== "" && parts[0] !== "0");
    if (isThousands) {
      if (!isGrouped(parts)) return null;
      intPart = parts.join("");
    } else {
      [intPart, fracPart] = parts;
    }
  } else {
    intPart = text;
  }

  if (intPart === "") intPart = "0";
  if (!/^\d+$/.test(intPart) || !/^\d*$/.test(fracPart)) return null;

  const value = Number(`${intPart}.${fracPart || "0"}`);
  return sign * (Math.round(value * 100) / 100);
}

/** Writes an amount the way it should appear in an amount field: "8700", "8700,5". */
export function formatAmountInput(value: number): string {
  return String(Math.round(value * 100) / 100).replace(".", ",");
}
