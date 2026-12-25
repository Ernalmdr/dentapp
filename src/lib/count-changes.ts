/** How many values differ between two versions of the same settings, for "Kaydedilmemiş 3 değişiklik var". */
export function countChanges(before: unknown, after: unknown): number {
  if (Object.is(before, after)) return 0;
  if (!isObject(before) || !isObject(after)) return 1;
  return [...new Set([...Object.keys(before), ...Object.keys(after)])].reduce((sum, key) => sum + countChanges(before[key], after[key]), 0);
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
