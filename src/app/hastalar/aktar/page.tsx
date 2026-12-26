"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CircleCheck, Download, Lock, TriangleAlert } from "lucide-react";
import BannerHeader from "@/components/layout/BannerHeader";
import ColumnMatcher from "@/components/patients/import/ColumnMatcher";
import FilePicker from "@/components/patients/import/FilePicker";
import RowPreview from "@/components/patients/import/RowPreview";
import { useModal } from "@/components/modals/ModalContext";
import EmptyState from "@/components/ui/EmptyState";
import FilterSelect from "@/components/ui/FilterSelect";
import LoadState from "@/components/ui/LoadState";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { outlineButton, primaryButton, softButton } from "@/components/ui/button-styles";
import { useAuth } from "@/lib/auth-context";
import { csvBlob } from "@/lib/csv";
import { saveBlob } from "@/lib/download";
import {
  ROW_STATE_LABELS,
  checkRows,
  findHeadingRow,
  guessMapping,
  mappingProblem,
  willImport,
  type CheckedRow,
  type ColumnMapping,
} from "@/lib/patient-import";
import { PATIENT_STATUSES, importPatients, usePatients } from "@/lib/patients-client";
import { isManagerLabel } from "@/lib/permissions";
import { TableFileError, readTableFile } from "@/lib/table-file";
import type { PatientStatus } from "@/lib/types";
import { useClinicToday } from "@/lib/use-clinic-today";
import { useLeaveWarning } from "@/lib/use-leave-warning";
import { cn, formatCount } from "@/lib/utils";

interface SourceFile {
  name: string;
  rows: string[][];
  /** Where the column names are; null when the file starts with the first patient. */
  headingRow: number | null;
  mapping: ColumnMapping;
}

/** An import that was started. The rows are kept as they were checked: once saved, every patient would show as a duplicate. */
interface ImportRun {
  rows: CheckedRow[];
  total: number;
  done: number;
  created: number;
  error: string | null;
}

const columnCount = (rows: string[][]) => rows.reduce((most, row) => Math.max(most, row.length), 0);

const headingsOf = ({ rows, headingRow }: Pick<SourceFile, "rows" | "headingRow">) =>
  Array.from({ length: columnCount(rows) }, (_, i) => (headingRow === null ? "" : (rows[headingRow][i] ?? "").trim()) || `${i + 1}. Sütun`);

/** The rows that were left out or need a look, with the reason first and the original cells after it. */
function downloadReport(headings: string[], rows: CheckedRow[]) {
  const reported = rows.filter((row) => row.state !== "ready");
  saveBlob(
    csvBlob(["Satır", "Sonuç", "Açıklama", ...headings], reported.map((row) => [row.line, ROW_STATE_LABELS[row.state], row.notes.join(" "), ...row.cells])),
    "hasta-aktarma-raporu.csv",
  );
}

export default function PatientImportPage() {
  const { user, registeredUsers } = useAuth();
  return (
    <div className="space-y-8">
      <BannerHeader
        title="Hasta Aktar"
        description="Önceki programınızdaki hasta kartlarını Excel ya da CSV listesinden aktarınız."
        breadcrumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Hastalar", href: "/hastalar" }, { label: "Hasta Aktar" }]}
      />
      {registeredUsers.length > 0 && !isManagerLabel(user.role) ? (
        <EmptyState variant="filter" icon={Lock} size="page" message="Bu Bölüme Yetkiniz Yok" subMessage="Toplu hasta aktarmayı yalnızca klinik yöneticileri yapabilir." />
      ) : (
        <PatientImport />
      )}
    </div>
  );
}

function PatientImport() {
  const { showToast } = useModal();
  const today = useClinicToday();
  const { patients: existing, status } = usePatients();
  const [reading, setReading] = useState(false);
  const [file, setFile] = useState<SourceFile | null>(null);
  const [patientStatus, setPatientStatus] = useState<PatientStatus>("Takip");
  const [run, setRun] = useState<ImportRun | null>(null);
  const running = run !== null && run.done < run.total && run.error === null;
  useLeaveWarning(running);

  const problem = file && mappingProblem(file.mapping);
  const checked = useMemo(() => {
    if (!file || problem || !today) return [];
    const firstRow = file.headingRow === null ? 0 : file.headingRow + 1;
    return checkRows(file.rows.slice(firstRow), firstRow + 1, file.mapping, existing, today.iso);
  }, [file, problem, existing, today]);
  const importable = useMemo(() => checked.filter(willImport), [checked]);

  const openFile = async (source: File) => {
    setReading(true);
    try {
      const rows = await readTableFile(source);
      if (rows.every((row) => row.every((cell) => !cell.trim()))) throw new TableFileError("Dosyada satır bulunamadı.");
      const headingRow = findHeadingRow(rows);
      const mapping = headingRow === null ? Array<null>(columnCount(rows)).fill(null) : guessMapping(headingsOf({ rows, headingRow }));
      setFile({ name: source.name, rows, headingRow, mapping });
    } catch (err) {
      showToast(err instanceof TableFileError ? err.message : "Dosya okunamadı. Lütfen dosyayı kontrol edip yeniden deneyiniz.", "error");
    } finally {
      setReading(false);
    }
  };

  const start = async (from: ImportRun) => {
    const rows = from.rows.filter(willImport);
    setRun({ ...from, error: null });
    try {
      await importPatients(
        rows.map((row) => row.patient),
        patientStatus,
        ({ done, created, skipped }) => {
          // Someone else registered these patients after the rows were checked.
          const late = new Set(skipped.map((i) => rows[i].line));
          setRun((r) => r && {
            ...r,
            done,
            created: r.created + created,
            rows: late.size === 0 ? r.rows : r.rows.map((row) => (late.has(row.line) ? { ...row, state: "duplicate", notes: ["Bu hasta zaten kayıtlı."] } : row)),
          });
        },
        from.done,
      );
    } catch (err) {
      setRun((r) => r && { ...r, error: (err as Error).message });
    }
  };

  if (!status.ready) return <LoadState {...status} title="Hastalar Yüklenemedi" size="page" skeleton={<PageSkeleton />} />;
  if (!file) return <FilePicker reading={reading} onFile={openFile} />;

  const headings = headingsOf(file);
  if (run) {
    return (
      <RunResult
        run={run}
        running={running}
        onContinue={() => start(run)}
        onDownload={() => downloadReport(headings, run.rows)}
        onRestart={() => {
          setRun(null);
          setFile(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-10">
      <section>
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <h2 className="font-serif text-2xl leading-tight text-text-primary">Sütunları Eşleştiriniz</h2>
            <p className="mt-1 max-w-2xl break-words text-sm text-text-secondary">
              {file.name}. Tanıdığımız sütunları eşleştirdik; örnek değerlere bakarak kontrol ediniz.
            </p>
            <label className="mt-3 flex w-fit cursor-pointer items-center gap-2 text-sm text-text-body">
              <input
                type="checkbox"
                checked={file.headingRow !== null}
                onChange={(e) => setFile({ ...file, headingRow: e.target.checked ? (findHeadingRow(file.rows) ?? 0) : null })}
                className="h-4 w-4 cursor-pointer accent-green-800"
              />
              Dosyada sütun adları var
            </label>
          </div>
          <button type="button" onClick={() => setFile(null)} className={cn(outlineButton, "shrink-0")}>
            Başka Dosya Seç
          </button>
        </div>
        <ColumnMatcher
          headings={headings}
          rows={file.rows.slice(file.headingRow === null ? 0 : file.headingRow + 1)}
          mapping={file.mapping}
          onChange={(mapping) => setFile({ ...file, mapping })}
        />
      </section>

      <section>
        <h2 className="mb-1 font-serif text-2xl leading-tight text-text-primary">Satırları Kontrol Ediniz</h2>
        {problem ? (
          <p className="mt-3 flex items-center gap-2 text-sm text-status-warning-text">
            <TriangleAlert className="h-4 w-4 shrink-0" />
            {problem}
          </p>
        ) : (
          <>
            <p className="mb-4 max-w-2xl text-sm text-text-secondary">
              Kayıtlı hastalar ve dosyada tekrar eden satırlar atlanır, mevcut kartlar değişmez. Okunamayan alanlar boş bırakılır, hasta yine aktarılır.
            </p>
            <RowPreview rows={checked} />
          </>
        )}
      </section>

      <div className="flex flex-col gap-3 border-t border-neutral-border-strong pt-5 sm:flex-row sm:items-center sm:justify-between">
        <FilterSelect
          label="Aktarılan Hastaların Durumu"
          value={patientStatus}
          onChange={(value) => setPatientStatus(value as PatientStatus)}
          options={PATIENT_STATUSES.map((s) => ({ value: s, label: s }))}
        />
        <button
          type="button"
          disabled={importable.length === 0}
          onClick={() => start({ rows: checked, total: importable.length, done: 0, created: 0, error: null })}
          className={cn(primaryButton, "disabled:cursor-not-allowed disabled:opacity-60")}
        >
          {importable.length > 0 ? `${formatCount(importable.length)} Hastayı Aktar` : "Aktarılacak Hasta Yok"}
        </button>
      </div>
    </div>
  );
}

interface RunResultProps {
  run: ImportRun;
  running: boolean;
  onContinue: () => void;
  onDownload: () => void;
  onRestart: () => void;
}

/** Progress while the patients are saved, then what came in and what did not. */
function RunResult({ run, running, onContinue, onDownload, onRestart }: RunResultProps) {
  const count = (matches: (row: CheckedRow) => boolean) => run.rows.filter(matches).length;
  const toCheck = count((r) => r.state === "warning");
  const duplicates = count((r) => r.state === "duplicate");
  const unread = count((r) => r.state === "error");
  const finished = !running && run.error === null;

  return (
    <section className="rounded-3xl border border-neutral-border bg-neutral-surface p-6 sm:p-9" aria-live="polite">
      <p className="flex items-center gap-2 text-sm font-semibold text-text-secondary">
        {run.error ? (
          <TriangleAlert className="h-4 w-4 text-status-danger-text" />
        ) : (
          finished && <CircleCheck className="h-4 w-4 text-status-success-text" />
        )}
        {run.error ? "Aktarma Yarıda Kaldı" : finished ? "Aktarma Tamamlandı" : "Hastalar Aktarılıyor..."}
      </p>
      <p className="mt-2 font-serif text-4xl leading-tight text-text-primary">{formatCount(run.created)} hasta eklendi</p>

      {!finished && (
        <div
          role="progressbar"
          aria-label="Aktarılan satırlar"
          aria-valuemin={0}
          aria-valuemax={run.total}
          aria-valuenow={run.done}
          className="mt-5 h-2 max-w-xl overflow-hidden rounded-full bg-neutral-track"
        >
          <div className="h-full rounded-full bg-green-800 transition-all duration-200 dark:bg-green-400" style={{ width: `${(run.done / run.total) * 100}%` }} />
        </div>
      )}
      {running && <p className="mt-3 text-sm text-text-secondary">Bu sayfayı kapatmayınız.</p>}
      {run.error && (
        <p className="mt-3 max-w-xl text-sm text-text-body">
          {run.error} Eklenen hastalar kaydedildi; devam ederseniz kaldığı yerden sürer ve kimse iki kez eklenmez.
        </p>
      )}

      {finished && (
        <ul className="mt-4 space-y-1 text-sm text-text-body">
          {toCheck > 0 && <li>{formatCount(toCheck)} hastada kontrol edilecek bir bilgi var: okunamayan bir alan ya da aynı adlı başka bir hasta.</li>}
          {duplicates > 0 && <li>{formatCount(duplicates)} satır zaten kayıtlı ya da dosyada tekrar eden hasta olduğu için atlandı.</li>}
          {unread > 0 && <li>{formatCount(unread)} satır ad ya da soyad bulunamadığı için aktarılmadı.</li>}
        </ul>
      )}

      {!running && (
        <div className="mt-6 flex flex-wrap gap-3">
          {run.error ? (
            <button type="button" onClick={onContinue} className={primaryButton}>
              Kaldığı Yerden Devam Et
            </button>
          ) : (
            <Link href="/hastalar" className={primaryButton}>
              Hasta Listesine Git
            </Link>
          )}
          {toCheck + duplicates + unread > 0 && (
            <button type="button" onClick={onDownload} className={outlineButton}>
              <Download className="h-4 w-4" />
              Bu Satırları İndir
            </button>
          )}
          <button type="button" onClick={onRestart} className={softButton}>
            Başka Dosya Aktar
          </button>
        </div>
      )}
    </section>
  );
}
