// Button class strings from DESIGN.md §5, for links and buttons that cannot share a component.

export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-green-800 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-green-700 dark:bg-green-400 dark:hover:bg-green-500 cursor-pointer";

export const softButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-soft px-4 py-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-neutral-border cursor-pointer";

/** The confirming button of a step that cannot be undone. */
export const dangerButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-status-danger-text px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-90 dark:text-neutral-bg cursor-pointer";

/** Small versions, for cards and empty states. */
export const primaryButtonSmall =
  "inline-flex items-center justify-center gap-1.5 rounded-xl bg-green-800 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-green-700 dark:bg-green-400 dark:hover:bg-green-500 cursor-pointer";

export const softButtonSmall =
  "inline-flex items-center justify-center gap-1.5 rounded-xl bg-neutral-soft px-4 py-2 text-xs font-medium text-text-primary transition-colors hover:bg-neutral-border cursor-pointer";
