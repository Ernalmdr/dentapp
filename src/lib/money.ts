// Money is stored as integer kuruş so sums never pick up float rounding errors.
export const toKurus = (lira: number): number => Math.round(lira * 100);
export const fromKurus = (kurus: number): number => kurus / 100;
