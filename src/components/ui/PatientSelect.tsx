"use client";

import { usePatients } from "@/lib/patients-client";

interface PatientSelectProps {
  value: string;
  onChange: (patientId: string) => void;
  className?: string;
  required?: boolean;
}

/** Picks a registered patient of the clinic, labelled with name and HS number. */
export default function PatientSelect({ value, onChange, className, required }: PatientSelectProps) {
  const { patients, status } = usePatients();

  return (
    <select required={required} value={value} onChange={(e) => onChange(e.target.value)} className={className}>
      <option value="">{status.error ? "Hastalar yüklenemedi" : status.loading ? "Hastalar yükleniyor..." : "Hasta seçin"}</option>
      {patients.map((p) => (
        <option key={p.id} value={p.id}>
          {p.firstName} {p.lastName} · {p.hsNo}
        </option>
      ))}
    </select>
  );
}
