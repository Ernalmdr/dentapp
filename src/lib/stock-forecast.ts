// When a stock item runs out, from how fast it was used lately. Plain averages, no AI.

export interface StockForecast {
  /** Average use per day, in the item's unit. */
  dailyUse: number;
  /** Whole days until nothing is left at this pace. */
  daysLeft: number;
}

/** Use is averaged over this many days, or since the item was added when that is shorter. */
export const FORECAST_WINDOW_DAYS = 90;
/** Less history than this says too little about the pace. */
const MIN_DAYS = 14;
const MIN_USES = 3;

/** Items ending within this many days are worth ordering now. */
export const SOON_DAYS = 14;
/** How long an order should last. */
export const ORDER_DAYS = 30;

interface Usage {
  quantity: number;
  /** Net quantity used in the window: withdrawals and count corrections. */
  used: number;
  /** How many times stock went down in the window. */
  uses: number;
  /** Days since the item was added. */
  ageDays: number;
}

export function stockForecast({ quantity, used, uses, ageDays }: Usage): StockForecast | undefined {
  const days = Math.min(FORECAST_WINDOW_DAYS, ageDays);
  if (days < MIN_DAYS || uses < MIN_USES || used <= 0) return undefined;
  const dailyUse = used / days;
  return { dailyUse, daysLeft: Math.floor(quantity / dailyUse) };
}

export const endsSoon = ({ forecast }: { forecast?: StockForecast }) => forecast !== undefined && forecast.daysLeft <= SOON_DAYS;
