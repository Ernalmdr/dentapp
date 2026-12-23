/** The next free code of a clinic's own series: the highest <PREFIX>-<n> in use plus one, from 101 on. */
export function nextCode(prefix: string, codes: string[]): string {
  const used = codes.filter((c) => c.startsWith(`${prefix}-`)).map((c) => Number(c.slice(prefix.length + 1)) || 0);
  return `${prefix}-${Math.max(100, ...used) + 1}`;
}
