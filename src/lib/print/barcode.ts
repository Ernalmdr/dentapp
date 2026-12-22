// Barcode encoders for stock labels. The result is a string of modules: "1" is a bar, "0" a space.

const EAN_L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
/** Which left digits use the G (mirrored R) pattern, by the first digit. */
const EAN_PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

/** True for 13 digits with a correct check digit. */
export function isEan13(code: string): boolean {
  if (!/^\d{13}$/.test(code)) return false;
  const sum = [...code.slice(0, 12)].reduce((total, d, i) => total + Number(d) * (i % 2 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(code[12]);
}

export function encodeEan13(code: string): string {
  const digits = [...code].map(Number);
  const right = (d: number) => EAN_L[d].replace(/[01]/g, (b) => (b === "1" ? "0" : "1"));
  const left = digits.slice(1, 7).map((d, i) => (EAN_PARITY[digits[0]][i] === "L" ? EAN_L[d] : [...right(d)].reverse().join("")));
  return `101${left.join("")}01010${digits.slice(7).map(right).join("")}101`;
}

/** Code 128 bar/space widths for values 0-102, then Start A/B/C. */
const CODE128 = (
  "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 " +
  "223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 " +
  "112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 " +
  "311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 " +
  "122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 " +
  "214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232"
).split(" ");
const START_B = 104;
const STOP = "2331112";

/** Code 128 (set B): letters, digits and signs of plain ASCII. */
export const isCode128 = (code: string) => /^[\x20-\x7e]+$/.test(code);

export function encodeCode128(code: string): string {
  const values = [...code].map((c) => c.charCodeAt(0) - 32);
  const check = values.reduce((sum, v, i) => sum + v * (i + 1), START_B) % 103;
  const widths = [START_B, ...values, check].map((v) => CODE128[v]).join("") + STOP;
  return [...widths].map((w, i) => (i % 2 ? "0" : "1").repeat(Number(w))).join("");
}
