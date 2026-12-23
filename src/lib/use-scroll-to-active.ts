import { useEffect, useRef } from "react";

/**
 * Keeps the `aria-current` item of a sideways scrolling tab row in view on narrow screens.
 * Runs again when `activeKey` changes; only the row scrolls, never the page.
 */
export function useScrollToActive<T extends HTMLElement>(activeKey: string) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const row = ref.current;
    const item = row?.querySelector("[aria-current]");
    if (!row || !item) return;
    const rowBox = row.getBoundingClientRect();
    const itemBox = item.getBoundingClientRect();
    row.scrollLeft += itemBox.left + itemBox.width / 2 - (rowBox.left + rowBox.width / 2);
  }, [activeKey]);
  return ref;
}
