"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

/**
 * Hooks for reading client-only state (localStorage, "is this the browser?")
 * without calling setState inside an effect. Both are built on
 * useSyncExternalStore, so the server render and the first client render
 * use the fallback, and the stored value appears right after hydration.
 */

const noopSubscribe = () => () => {};

/** false during SSR and hydration, true once running in the browser. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}

const CHANGE_EVENT = "dentapp:local-storage";

// Last raw value seen for each key. Writes land here even when localStorage
// refuses them (quota, private mode), so the UI still reflects the change for
// the rest of the session, as the old useState-based pages did.
const rawCache = new Map<string, string | null>();

function readRaw(key: string): string | null {
  if (rawCache.has(key)) return rawCache.get(key) ?? null;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    // storage unavailable
  }
  rawCache.set(key, raw);
  return raw;
}

function subscribeToKey(key: string, onChange: () => void) {
  // Pick up writes made elsewhere (other pages writing localStorage directly)
  // since this key was last read.
  rawCache.delete(key);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === key) {
      rawCache.delete(key);
      onChange();
    }
  };
  const onLocalChange = (e: Event) => {
    if ((e as CustomEvent<string>).detail === key) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onLocalChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onLocalChange);
  };
}

export const parseJson = <T>(raw: string): T => JSON.parse(raw) as T;

/** Accepts only a non-empty JSON array; anything else falls back to the default. */
export const parseNonEmptyArray = <T>(raw: string): T[] | undefined => {
  const parsed: unknown = JSON.parse(raw);
  return Array.isArray(parsed) && parsed.length > 0 ? (parsed as T[]) : undefined;
};

/** Returns false if the value could not be written to localStorage. */
type SetStoredValue<T> = (next: T | ((prev: T) => T)) => boolean;

/**
 * useState backed by a localStorage key. Values are stored as JSON.
 *
 * `fallback` and `parse` should be stable (module-level constants or
 * functions) so the parsed value is memoized between renders. `parse` may
 * return undefined, or throw, to fall back to `fallback`.
 */
export function useLocalStorageState<T>(
  key: string,
  fallback: T,
  parse: (raw: string) => T | undefined = parseJson
): [T, SetStoredValue<T>] {
  const subscribe = useCallback(
    (onChange: () => void) => subscribeToKey(key, onChange),
    [key]
  );
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(key),
    () => null
  );

  const decode = useCallback(
    (value: string | null): T => {
      if (value === null) return fallback;
      try {
        return parse(value) ?? fallback;
      } catch {
        return fallback;
      }
    },
    [fallback, parse]
  );

  const value = useMemo(() => decode(raw), [decode, raw]);

  const setValue = useCallback<SetStoredValue<T>>(
    (next) => {
      const resolved =
        typeof next === "function"
          ? (next as (prev: T) => T)(decode(readRaw(key)))
          : next;
      const serialized = JSON.stringify(resolved);
      rawCache.set(key, serialized);
      let persisted = true;
      try {
        window.localStorage.setItem(key, serialized);
      } catch {
        // keep the in-memory value even if storage is full or unavailable
        persisted = false;
      }
      window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: key }));
      return persisted;
    },
    [decode, key]
  );

  return [value, setValue];
}
