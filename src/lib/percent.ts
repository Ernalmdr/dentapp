/** "%10" -> 10; falls back when the text has no number. */
export function percentFrom(text: string, fallback: number): number {
  const n = parseInt(text.replace("%", ""), 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}
