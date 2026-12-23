"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api-client";

/** How far a list or record has come; spread into <LoadState>. */
export interface LoadStatus {
  /** The data is there and the last read succeeded. */
  ready: boolean;
  /** Until the first answer, and again after `onRetry`. */
  loading: boolean;
  /** Why the last read failed; null once it succeeds. */
  error: Error | null;
  onRetry: () => void;
}

/** A figure from the data, or a dash while it is not known, so that 0 always means zero. */
export const whenLoaded = <V,>(status: LoadStatus, value: V): V | "–" => (status.ready ? value : "–");

interface ResourceState<T> {
  key: string;
  data: T | null;
  error: Error | null;
}

/**
 * Reads the given API addresses together and keeps their answers, so a page can tell
 * "still loading", "could not be loaded" and "really empty" apart.
 * `data` is a tuple in the order of `urls`, null until the first answer. Pass null to wait.
 * A change of `version` reads again while the current data stays on screen.
 */
export function useResource<T extends unknown[]>(urls: string[] | null, version?: unknown) {
  const key = urls?.join(" ") ?? "";
  const [state, setState] = useState<ResourceState<T>>({ key, data: null, error: null });
  const lastRequest = useRef(0);

  /** Never rejects: a failed read is reported through `error` and the previous data is kept. */
  const reload = useCallback(async () => {
    if (!key) return;
    const request = ++lastRequest.current;
    const result = await Promise.all(key.split(" ").map((url) => api<unknown>(url))).then(
      (data) => ({ data: data as T, error: null }),
      (error: Error) => ({ error }),
    );
    // A slower, older answer must not replace a newer one.
    if (request !== lastRequest.current) return;
    setState((prev) => ({ key, data: prev.key === key ? prev.data : null, ...result }));
  }, [key]);

  useEffect(() => {
    reload();
  }, [reload, version]);

  const onRetry = useCallback(() => {
    setState({ key, data: null, error: null });
    reload();
  }, [key, reload]);

  /** Replaces the data with what a save returned, without reading again. */
  const setData = useCallback(
    (update: (prev: T) => T) => setState((prev) => (prev.key === key && prev.data ? { ...prev, data: update(prev.data) } : prev)),
    [key],
  );

  /** Waits for a change, then reads again. Rejects only when the change itself failed. */
  const run = useCallback(
    async <R,>(change: Promise<R>) => {
      const result = await change;
      await reload();
      return result;
    },
    [reload],
  );

  // An answer for other addresses (e.g. the previous patient) is not shown under the new ones.
  const { data, error } = state.key === key ? state : { data: null, error: null };
  const status: LoadStatus = { ready: Boolean(data) && !error, loading: !data && !error, error, onRetry };
  return { data, status, reload, run, setData };
}
