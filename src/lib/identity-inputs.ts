"use client";

import { INVALID_TC_MESSAGE, isValidTcNo } from "@/lib/identity";

interface Ids {
  tcNo: string;
  passportNo: string;
}

/**
 * Props of the T.C. kimlik no and passport boxes of a patient form. One of the two must be filled in;
 * `savedTcNo` (already on the card) is accepted as it is.
 */
export function identityInputs(ids: Ids, onChange: (patch: Partial<Ids>) => void, savedTcNo = "") {
  const tcNo = ids.tcNo.trim();
  const invalid = tcNo !== "" && tcNo !== savedTcNo && !isValidTcNo(tcNo);
  return {
    tcNo: {
      type: "text",
      inputMode: "numeric",
      maxLength: 11,
      required: !ids.passportNo.trim(),
      value: ids.tcNo,
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange({ tcNo: e.target.value.replace(/\D/g, "") }),
      // The browser shows the message on this box when the form is sent.
      ref: (el: HTMLInputElement | null) => el?.setCustomValidity(invalid ? INVALID_TC_MESSAGE : ""),
      "aria-invalid": (invalid && tcNo.length === 11) || undefined,
    },
    passportNo: {
      type: "text",
      autoCapitalize: "characters",
      maxLength: 20,
      pattern: "[A-Za-z0-9 ]{5,20}",
      title: "5-20 harf ve rakam",
      value: ids.passportNo,
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange({ passportNo: e.target.value.toLocaleUpperCase("en-US") }),
    },
    /** Shown under the T.C. box once all 11 digits are typed. */
    tcError: invalid && tcNo.length === 11 ? INVALID_TC_MESSAGE : null,
  } as const;
}
