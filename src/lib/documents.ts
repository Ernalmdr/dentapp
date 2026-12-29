// Onam formları and sözleşmeler: shapes shared by the pages and the server.
// Patient name, TC and phone come from the patient record; dates are ISO strings.
import { identityOf } from "./identity";

export const CONSENT_CATEGORIES = ["İmplantoloji", "Endodonti", "Çene Cerrahisi", "Anestezi", "Ortodonti", "Pedodonti"] as const;
export const CONSENT_STATUSES = ["Bekliyor", "İmzalandı", "İptal Edildi"] as const;
/** Only paper signatures are recorded now; the other two are on older forms, which keep showing them. */
export const SIGNATURE_TYPES = ["Dijital Tablet", "SMS Onay Kodu", "Islak İmza"] as const;
export const PAPER_SIGNATURE = "Islak İmza" satisfies (typeof SIGNATURE_TYPES)[number];
export const RISK_LEVELS = ["Yüksek Risk", "Standart Risk", "Düşük Risk"] as const;

export const CONTRACT_TYPES = ["Tedavi Sözleşmesi", "Taksitli Ödeme Anlaşması", "Garanti Sertifikası", "KVKK & Açık Rıza"] as const;
export const CONTRACT_STATUSES = ["Onay Bekliyor", "Yürürlükte", "Tamamlandı", "Feshedildi"] as const;

interface PatientRef {
  patientId: string;
  patientName: string;
  patientTc: string;
  /** Of a patient without a T.C. number. */
  patientPassportNo: string;
  patientPhone: string;
  dentistId?: string;
  doctorName: string;
}

export interface ConsentForm extends PatientRef {
  id: string;
  protocolNo: string;
  treatmentType: string;
  treatmentCategory: (typeof CONSENT_CATEGORIES)[number];
  createdAt: string;
  signedAt?: string;
  status: (typeof CONSENT_STATUSES)[number];
  signatureType?: (typeof SIGNATURE_TYPES)[number];
  /** Photos of the signed paper, oldest first. */
  fileIds: string[];
  riskLevel: (typeof RISK_LEVELS)[number];
  notes?: string;
}

export interface ContractRecord extends PatientRef {
  id: string;
  contractNo: string;
  contractType: (typeof CONTRACT_TYPES)[number];
  treatmentScope: string;
  totalAmount: number;
  installmentCount: number;
  downPayment: number;
  warrantyPeriod?: string;
  /** YYYY-MM-DD */
  startDate: string;
  status: (typeof CONTRACT_STATUSES)[number];
  isSignedDigitally: boolean;
  /** Photos of the signed paper, oldest first. */
  fileIds: string[];
  notes?: string;
}

/** Documents the patient signs on paper. */
export type SignableType = "consent" | "contract";
export type SignatureState = "pending" | "signed" | "void";

export const SIGNATURE_LABELS: Record<SignatureState, string> = { pending: "İmza Bekliyor", signed: "İmzalı", void: "İptal" };

const SIGNATURE_STATES: Record<ConsentForm["status"] | ContractRecord["status"], SignatureState> = {
  Bekliyor: "pending",
  İmzalandı: "signed",
  "İptal Edildi": "void",
  "Onay Bekliyor": "pending",
  Yürürlükte: "signed",
  Tamamlandı: "signed",
  Feshedildi: "void",
};
export const signatureState = (status: ConsentForm["status"] | ContractRecord["status"]) => SIGNATURE_STATES[status];

/** "22.11.2026 10:15" in clinic time for an ISO timestamp. */
export function formatDateTime(iso: string): string {
  const local = new Date(new Date(iso).getTime() + 3 * 60 * 60 * 1000).toISOString();
  return `${local.slice(8, 10)}.${local.slice(5, 7)}.${local.slice(0, 4)} ${local.slice(11, 16)}`;
}

/** The number of the patient a consent form or contract belongs to. */
export const documentIdentity = (doc: { patientTc: string; patientPassportNo: string }) =>
  identityOf({ tcNo: doc.patientTc, passportNo: doc.patientPassportNo });
