/**
 * Build-time mode of a deployment.
 * - "live" (NEXT_PUBLIC_APP_MODE=live): real clinic data. No demo account or demo seed, and
 *   simulated features (fake SMS sending, AI analysis, e-invoice integration) are hidden.
 * - anything else (default): the public demo, as it has been so far.
 * NEXT_PUBLIC_ so that client components see the same value; it is fixed at build time.
 */
export const IS_LIVE = process.env.NEXT_PUBLIC_APP_MODE === "live";

/** Simulated features are shown only in the demo, never next to real patient data. */
export const SHOW_SIMULATIONS = !IS_LIVE;
