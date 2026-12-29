import type { SignableType, SignatureState } from "./documents";
import { canAccess, type ClinicArea } from "./permissions";

/** The printable documents on the Belgeler page, in display order. */
export const DOCUMENT_TYPES = [
  { id: "prescription", label: "Reçete", paper: ["A5", "A4"], category: "patient", area: "prescription" },
  { id: "consent", label: "Aydınlatılmış Onam Formu", paper: ["A4"], category: "patient", area: "clinical" },
  { id: "report", label: "İstirahat Raporu", paper: ["A4"], category: "patient", area: "clinical" },
  { id: "card", label: "Hasta Klinik Kartı", paper: ["A4", "Çok Sayfa"], category: "patient", area: "patient" },
  { id: "invoice", label: "Fatura / Döküm", paper: ["A4"], category: "finance", area: "billing" },
  { id: "receipt", label: "Tahsilat Makbuzu", paper: ["A4", "2 Nüsha"], category: "finance", area: "billing" },
  { id: "contract", label: "Tedavi Sözleşmesi", paper: ["A4", "Çok Sayfa"], category: "finance", area: "billing" },
  { id: "cash", label: "Kasa / Gün Sonu Özeti", paper: ["A4"], category: "finance", area: "billing" },
  { id: "label", label: "Stok Barkod Etiketi", paper: ["A4", "50 × 30 mm"], category: "stock", area: "stock" },
] as const satisfies readonly { id: string; label: string; paper: string[]; category: string; area: ClinicArea }[];

export type DocumentType = (typeof DOCUMENT_TYPES)[number];
export type DocumentTypeId = DocumentType["id"];

export const DOCUMENT_CATEGORIES = [
  { id: "patient", label: "Hasta Belgeleri" },
  { id: "finance", label: "Finans Belgeleri" },
  { id: "stock", label: "Stok Belgeleri" },
] as const;
export type DocumentCategoryId = (typeof DOCUMENT_CATEGORIES)[number]["id"];

/** Types whose every document is a stored record; the others are printed from live data. */
export const RECORD_TYPES = ["prescription", "consent", "report", "invoice", "receipt", "contract"] as const;
export type RecordTypeId = (typeof RECORD_TYPES)[number];
export const isRecordType = (id: DocumentTypeId): id is RecordTypeId => (RECORD_TYPES as readonly string[]).includes(id);

export const DOCUMENT_PERIODS = [
  { days: 30, label: "Son 30 Gün" },
  { days: 90, label: "Son 90 Gün" },
  { days: 365, label: "Son 1 Yıl" },
  { days: 0, label: "Tüm Zamanlar" },
] as const;

export interface DocumentRecord {
  id: string;
  type: RecordTypeId;
  /** Missing only for a payment saved while the numbering update was being deployed. */
  number?: string;
  patientId: string;
  patientName: string;
  createdAt: string;
  createdByName?: string;
  /** Only documents the patient signs. */
  signature?: { state: SignatureState; fileIds: string[] };
  /** The member may only add photos of the signed paper: not open the document, nor see its photos. */
  addOnly?: true;
}

export type SignableRecord = DocumentRecord & { type: SignableType; signature: NonNullable<DocumentRecord["signature"]> };
export const isSignable = (record: DocumentRecord): record is SignableRecord => record.signature !== undefined;

export interface DocumentLibrary {
  /** Records per type, for the types the member may see. */
  counts: Partial<Record<DocumentTypeId, number>>;
  /** Matching records, newest first. */
  records: DocumentRecord[];
  hasMore: boolean;
}

/** One patient's documents, of the types the member may see. */
export interface PatientDocuments {
  types: DocumentTypeId[];
  records: DocumentRecord[];
  hasMore: boolean;
}

const fold = (text: string) => text.toLocaleLowerCase("tr-TR").trim();
export const matchesType = (type: DocumentType, search: string) => fold(type.label).includes(fold(search));
export const visibleTypes = (role: string): DocumentType[] => DOCUMENT_TYPES.filter((t) => canAccess(role, t.area));
