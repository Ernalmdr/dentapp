// KVKK records on a patient: when the privacy notice (aydınlatma metni) was given,
// and the explicit consents for purposes beyond treatment. Treatment itself needs
// no consent (KVKK m.6/3), so nothing here gates clinical work.

/** Recorded once given; "granted" is always true for it. */
export const NOTICE = "notice" as const;

/** Optional purposes, each consented to (or withdrawn) on its own. */
export const CONSENT_PURPOSES = ["reminders", "education", "marketing"] as const;
export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number];
export type ConsentRecordPurpose = typeof NOTICE | ConsentPurpose;

export const CONSENT_LABELS: Record<ConsentRecordPurpose, string> = {
  notice: "Aydınlatma metni verildi",
  reminders: "Randevu hatırlatma ve bilgilendirme mesajları (e-posta/SMS)",
  education: "Fotoğrafların kimliği belli olmadan eğitim ve bilimsel yayınlarda kullanılması",
  marketing: "Kampanya ve duyuruların gönderilmesi",
};

export interface ConsentRecord {
  purpose: ConsentRecordPurpose;
  granted: boolean;
  /** ISO timestamp */
  recordedAt: string;
  recordedBy?: string;
}

export interface PatientConsents {
  /** When the privacy notice was given, if it was. */
  noticeAt: string | null;
  /** The latest record for each purpose; a purpose with no record has not been consented to. */
  current: Partial<Record<ConsentPurpose, ConsentRecord>>;
  /** Every record, newest first (KVKK proof). */
  history: ConsentRecord[];
}

/** Folds the history (newest first) into the current state. */
export function summarizeConsents(history: ConsentRecord[]): PatientConsents {
  const current: PatientConsents["current"] = {};
  let noticeAt: string | null = null;
  for (const record of history) {
    if (record.purpose === NOTICE) noticeAt ??= record.recordedAt;
    else current[record.purpose] ??= record;
  }
  return { noticeAt, current, history };
}

export const hasConsent = (consents: PatientConsents, purpose: ConsentPurpose) => consents.current[purpose]?.granted === true;
