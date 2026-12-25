// Button class strings from DESIGN.md §5, for links and buttons that cannot share a component.

export const primaryButton =
  "inline-flex items-center [&>svg]:shrink-0 justify-center gap-2 rounded-xl bg-green-800 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-green-700 dark:bg-green-400 dark:hover:bg-green-500 cursor-pointer";

export const softButton =
  "inline-flex items-center [&>svg]:shrink-0 justify-center gap-2 rounded-xl bg-neutral-soft px-4 py-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-neutral-border cursor-pointer";

/** The confirming button of a step that cannot be undone. */
export const dangerButton =
  "inline-flex items-center [&>svg]:shrink-0 justify-center gap-2 rounded-xl bg-status-danger-text px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-90 dark:text-neutral-bg cursor-pointer";

/** Small versions, for cards and empty states. */
export const primaryButtonSmall =
  "inline-flex items-center [&>svg]:shrink-0 justify-center gap-1.5 rounded-xl bg-green-800 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-green-700 dark:bg-green-400 dark:hover:bg-green-500 cursor-pointer";

export const softButtonSmall =
  "inline-flex items-center [&>svg]:shrink-0 justify-center gap-1.5 rounded-xl bg-neutral-soft px-4 py-2 text-xs font-medium text-text-primary transition-colors hover:bg-neutral-border cursor-pointer";

/** Second action beside a primary button: a visible frame, no fill. */
export const outlineButton =
  "inline-flex h-10 items-center [&>svg]:shrink-0 justify-center gap-2 rounded-xl border border-neutral-border bg-neutral-surface px-4 text-sm font-semibold text-text-primary transition-colors hover:bg-neutral-soft disabled:cursor-not-allowed disabled:bg-neutral-soft disabled:text-text-secondary cursor-pointer";

export const outlineButtonSmall =
  "inline-flex h-9 items-center [&>svg]:shrink-0 justify-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-surface px-3 text-[13px] font-semibold text-text-primary transition-colors hover:bg-neutral-soft disabled:cursor-not-allowed disabled:bg-neutral-soft disabled:text-text-secondary cursor-pointer";

export const ghostButtonSmall =
  "inline-flex h-9 items-center [&>svg]:shrink-0 justify-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-text-secondary transition-colors hover:bg-neutral-soft cursor-pointer";

/** Asks for a step that ends something but is confirmed first, e.g. closing every session. */
export const dangerOutlineButton =
  "inline-flex h-10 items-center [&>svg]:shrink-0 justify-center gap-2 rounded-xl border border-status-danger-border bg-status-danger-bg px-4 text-sm font-semibold text-status-danger-text transition-opacity hover:opacity-80 cursor-pointer";

/** Text link in the brand green. */
export const textLink = "font-semibold text-green-500 hover:underline dark:text-status-success-text cursor-pointer";

/** Frame of a row of buttons of which one is chosen, and its buttons. */
export const segmentedGroup = "rounded-xl bg-neutral-track p-1";
export const segmentedButton = (active: boolean) =>
  `inline-flex h-8 items-center [&>svg]:shrink-0 justify-center gap-1.5 rounded-lg px-3.5 text-[13px] font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
    active ? "bg-neutral-white text-text-primary shadow-2xs dark:bg-neutral-border-strong" : "text-text-secondary hover:text-text-primary"
  }`;
