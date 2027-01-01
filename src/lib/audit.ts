// What the access log (audit_log) records for an API request. Pure, so the
// rules can be tested; src/lib/server/audit.ts writes the rows.

export const AUDIT_ACTIONS = ["view", "create", "update", "delete"] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  view: "Görüntüleme",
  create: "Ekleme",
  update: "Güncelleme",
  delete: "Silme",
};

const METHOD_ACTIONS: Record<string, AuditAction> = { GET: "view", POST: "create", PUT: "update", PATCH: "update", DELETE: "delete" };

/** Reads that open patient records. Other reads (calendar, stock, reports) are not logged. */
const LOGGED_READS = [/^\/api\/patients(\/|$)/, /^\/api\/export$/, /^\/api\/images(\/|$)/, /^\/api\/incoming-images\/[^/]+\/file$/, /^\/api\/consent-forms(\/|$)/, /^\/api\/contracts(\/|$)/];

/** Routes never logged: the bell's own bookkeeping would drown out real access. */
const NEVER_LOGGED = [/^\/api\/notifications(\/|$)/];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Record ids: uuids (clinic data) and Better Auth's 32-character ids (users, invitations). */
const isId = (segment: string) => UUID.test(segment) || /^[A-Za-z0-9]{24,}$/.test(segment);

export interface AuditEntry {
  action: AuditAction;
  resource: string;
  recordId: string | null;
  patientId: string | null;
}

/** The log entry for a successful API request, or null when it is not logged. */
export function describeRequest(method: string, url: string): AuditEntry | null {
  const { pathname, searchParams } = new URL(url, "http://local");
  const action = METHOD_ACTIONS[method.toUpperCase()];
  if (!action || NEVER_LOGGED.some((re) => re.test(pathname))) return null;
  if (action === "view" && !LOGGED_READS.some((re) => re.test(pathname))) return null;

  const segments = pathname.split("/");
  const recordId = segments.find(isId) ?? null;
  const resource = segments.map((s) => (isId(s) ? ":id" : s)).join("/");
  const pathPatient = /^\/api\/patients\/([^/]+)/.exec(pathname)?.[1];
  const queryPatient = searchParams.get("patientId");
  const patientId = [pathPatient, queryPatient].find((id): id is string => Boolean(id && UUID.test(id))) ?? null;
  return { action, resource, recordId, patientId };
}

/** Opening a patient page reads several records at once; reads this close together are one visit. */
const VISIT_MS = 10_000;

type LoggedEntry = Pick<AuditEntry, "action" | "patientId"> & { userName: string; createdAt: string };

/**
 * Puts a user's reads of one patient within VISIT_MS together, so the list shows a visit as one line.
 * Only for display: every read stays in the log. Entries come newest first and keep that order.
 */
export function groupVisits<T extends LoggedEntry>(entries: T[]): [T, ...T[]][] {
  const groups: [T, ...T[]][] = [];
  for (const entry of entries) {
    const isVisit = ([first]: [T, ...T[]]) =>
      first.action === "view" &&
      first.patientId === entry.patientId &&
      first.userName === entry.userName &&
      Date.parse(first.createdAt) - Date.parse(entry.createdAt) <= VISIT_MS;
    const last = groups.at(-1);
    if (last && entry.action === "view" && entry.patientId && isVisit(last)) last.push(entry);
    else groups.push([entry]);
  }
  return groups;
}

/** Turkish names for the logged resources; unknown ones show their route. */
const RESOURCE_LABELS: Record<string, string> = {
  "/api/patients": "Hasta listesi",
  "/api/patients/import": "Hasta aktarma",
  "/api/patients/recall": "Aranacak hastalar",
  "/api/patients/:id": "Hasta kartı",
  "/api/patients/:id/account": "Hasta hesabı",
  "/api/patients/:id/anamnesis": "Anamnez",
  "/api/patients/:id/anamnesis/form": "Hasta sağlık formu",
  "/api/patients/:id/anamnesis/form/sms": "Sağlık formu SMS'i",
  "/api/patients/:id/brief": "Hasta özeti",
  "/api/patients/:id/calls": "Hasta araması",
  "/api/patients/:id/consents": "KVKK ve rızalar",
  "/api/patients/:id/documents": "Hasta belgeleri",
  "/api/patients/:id/export": "Hasta verisi dışa aktarma",
  "/api/patients/:id/invoices": "Faturalar",
  "/api/patients/:id/invoices/:id": "Fatura",
  "/api/patients/:id/invoices/billable": "Faturalanabilir tedaviler",
  "/api/patients/:id/notes": "Hasta notları",
  "/api/patients/:id/notes/summary": "Hasta notu özeti (yapay zekâ)",
  "/api/patients/:id/notes/:id": "Hasta notu",
  "/api/patients/:id/payment-plan": "Ödeme planı",
  "/api/patients/:id/payments": "Tahsilatlar",
  "/api/patients/:id/payments/:id": "Tahsilat",
  "/api/patients/:id/prescriptions": "Reçeteler",
  "/api/patients/:id/prescriptions/:id": "Reçete",
  "/api/patients/:id/reports": "İstirahat raporları",
  "/api/patients/:id/tooth-findings": "Diş bulguları",
  "/api/patients/:id/treatments": "Tedaviler",
  "/api/patients/:id/treatments/:id": "Tedavi",
  "/api/images": "Görüntüler",
  "/api/images/:id": "Görüntü",
  "/api/images/:id/file": "Görüntü dosyası",
  "/api/images/:id/xray": "Röntgen analizi (yapay zekâ)",
  "/api/incoming-images/:id": "Eşleşmeyi bekleyen film",
  "/api/incoming-images/:id/file": "Eşleşmeyi bekleyen film",
  "/api/incoming-images/:id/match": "Filmi hastayla eşleştirme",
  "/api/xray-agents": "Röntgen bağlantısı",
  "/api/xray-agents/:id": "Röntgen bağlantısı",
  "/api/consent-forms": "Onam formları",
  "/api/consent-forms/:id": "Onam formu",
  "/api/consent-forms/:id/files": "İmzalı onam formu fotoğrafı",
  "/api/consent-forms/:id/files/:id": "İmzalı onam formu fotoğrafı",
  "/api/contracts": "Sözleşmeler",
  "/api/contracts/:id": "Sözleşme",
  "/api/contracts/:id/files": "İmzalı sözleşme fotoğrafı",
  "/api/contracts/:id/files/:id": "İmzalı sözleşme fotoğrafı",
  "/api/contracts/:id/payment-plan": "Sözleşmeden ödeme planı",
  "/api/payment-plans/overdue": "Vadesi geçen taksitler",
  "/api/appointments": "Randevu",
  "/api/appointments/:id": "Randevu",
  "/api/appointment-requests/:id": "Online randevu talebi",
  "/api/appointment-requests/:id/approve": "Online randevu talebi",
  "/api/earnings/rates": "Hakediş oranı",
  "/api/lab-jobs": "Laboratuvar işi",
  "/api/lab-jobs/:id": "Laboratuvar işi",
  "/api/lab-jobs/:id/shipments": "Laboratuvar gönderimi",
  "/api/expenses": "Gider",
  "/api/expenses/:id": "Gider",
  "/api/stock": "Stok ürünü",
  "/api/stock/:id": "Stok ürünü",
  "/api/stock/:id/movements": "Stok hareketi",
  "/api/suppliers": "Firma",
  "/api/sms-account": "SMS hesabı",
  "/api/medicines": "İlaç listesi",
  "/api/tariffs": "Tarife",
  "/api/tariffs/:id": "Tarife",
  "/api/tariffs/:id/prices": "Tarife fiyatları",
  "/api/treatments": "Tedavi kataloğu",
  "/api/treatments/:id": "Tedavi kataloğu",
  "/api/treatments/reset": "Tedavi kataloğu",
  "/api/team": "Ekip",
  "/api/ai/guide-draft": "Rehber taslağı (yapay zekâ)",
  "/api/ai/question": "Soru anlama (yapay zekâ)",
  "/api/export": "Klinik verisi dışa aktarma",
};

const SETTINGS_LABEL = "Ayarlar";
export const SETTINGS_ROUTE_PREFIX = "/api/settings";

export const resourceLabel = (resource: string) =>
  RESOURCE_LABELS[resource] ?? (resource.startsWith(SETTINGS_ROUTE_PREFIX) ? SETTINGS_LABEL : resource);

/** Names for the "Kayıt" filter; one name can cover several routes. */
export const RECORD_LABELS = [...new Set([...Object.values(RESOURCE_LABELS), SETTINGS_LABEL])].sort((a, b) => a.localeCompare(b, "tr"));

/** The routes behind a name in RECORD_LABELS; `settings` stands for everything under SETTINGS_ROUTE_PREFIX. */
export const routesOfRecord = (label: string) => ({
  routes: Object.keys(RESOURCE_LABELS).filter((route) => RESOURCE_LABELS[route] === label),
  settings: label === SETTINGS_LABEL,
});
