"use client";

import { useId } from "react";

interface Props extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "list" | "onChange"> {
  value: string;
  onChange: (value: string) => void;
  suggestions: readonly string[];
}

/** A text box that offers known values while still taking a new one. */
export default function SuggestInput({ suggestions, onChange, ...input }: Props) {
  const listId = useId();
  return (
    <>
      <input type="text" autoComplete="off" {...input} list={listId} onChange={(e) => onChange(e.target.value)} />
      <datalist id={listId}>
        {suggestions.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </>
  );
}
