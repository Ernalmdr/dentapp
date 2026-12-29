"use client";

import { useEffect, useState } from "react";
import { api } from "./api-client";
import type { DocumentCategoryId, DocumentLibrary, DocumentTypeId } from "./document-library";

export interface DocumentFilters {
  q: string;
  type?: DocumentTypeId;
  category?: DocumentCategoryId;
  createdBy?: string;
  days: number;
  limit: number;
}

const TYPING_DELAY_MS = 250;

/** The Belgeler data for the filters; the previous result stays on screen while a new one loads. */
export function useDocumentLibrary(filters: DocumentFilters) {
  const [state, setState] = useState<{ query: string; data?: DocumentLibrary; error?: string }>({ query: "" });
  const [attempt, setAttempt] = useState(0);
  const query = new URLSearchParams(
    Object.entries(filters).flatMap(([key, value]) => (value === undefined || value === "" ? [] : [[key, String(value)]])),
  ).toString();

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(
      () => {
        api<DocumentLibrary>(`/api/documents?${query}`).then(
          (data) => !cancelled && setState({ query, data }),
          (err: Error) => !cancelled && setState((prev) => ({ query, data: prev.data, error: err.message })),
        );
      },
      filters.q ? TYPING_DELAY_MS : 0,
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, filters.q, attempt]);

  /** Reads the same query again and waits for the answer; the data on screen stays until then. */
  const reload = () => api<DocumentLibrary>(`/api/documents?${query}`).then((data) => setState({ query, data }));

  return { data: state.data, error: state.error, loading: state.query !== query, reload, retry: () => setAttempt((n) => n + 1) };
}
