"use client";

import { useState } from "react";

/**
 * Returns true on the first render and on any render where one of `deps`
 * differs (Object.is) from the previous render.
 *
 * Use it to reset local state when props change, by setting state during
 * render instead of in an effect, as described in
 * https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
 *
 *   if (useDepsChanged([isOpen, initialData])) {
 *     setName(initialData?.name ?? "");
 *   }
 */
export function useDepsChanged(deps: readonly unknown[]): boolean {
  const [prevDeps, setPrevDeps] = useState<readonly unknown[] | null>(null);
  const changed =
    prevDeps === null ||
    prevDeps.length !== deps.length ||
    deps.some((dep, i) => !Object.is(dep, prevDeps[i]));
  if (changed) setPrevDeps(deps);
  return changed;
}
