// Payment plans (taksit planı): pure helpers shared by the server and the hesap page.

export type InstallmentStatus = "Ödendi" | "Kısmi" | "Bekliyor" | "Gecikti";

export interface PlannedInstallment {
  /** 0 is the down payment (peşinat), 1.. the installments. */
  seq: number;
  dueDate: string; // YYYY-MM-DD
  amountKurus: number;
}

export interface AllocatedInstallment extends PlannedInstallment {
  paidKurus: number;
  status: InstallmentStatus;
}

/** "2026-01-31" + 1 month = "2026-02-28": the day is kept, or the month's last day. */
export function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, lastDay));
  return first.toISOString().slice(0, 10);
}

/**
 * Installments for a plan: the down payment due on `startDate` (if any), then `count` monthly
 * installments from `firstDueDate`. The remainder after equal kuruş shares goes to the last one.
 */
export function buildInstallments(input: {
  totalKurus: number;
  downPaymentKurus: number;
  count: number;
  startDate: string;
  firstDueDate: string;
}): PlannedInstallment[] {
  const { totalKurus, downPaymentKurus, count, startDate, firstDueDate } = input;
  const rest = totalKurus - downPaymentKurus;
  const share = Math.floor(rest / count);
  const list: PlannedInstallment[] = [];
  if (downPaymentKurus > 0) list.push({ seq: 0, dueDate: startDate, amountKurus: downPaymentKurus });
  for (let i = 1; i <= count; i++) {
    list.push({ seq: i, dueDate: addMonths(firstDueDate, i - 1), amountKurus: i === count ? rest - share * (count - 1) : share });
  }
  return list;
}

/**
 * Spreads what the patient paid since the plan started over the installments, oldest due first,
 * and marks each: paid, partly paid, waiting, or overdue (due before `today` and not fully paid).
 */
export function allocatePayments(installments: PlannedInstallment[], paidKurus: number, today: string): AllocatedInstallment[] {
  let left = paidKurus;
  return [...installments]
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.seq - b.seq)
    .map((inst) => {
      const paid = Math.min(inst.amountKurus, Math.max(0, left));
      left -= paid;
      const status: InstallmentStatus =
        paid >= inst.amountKurus ? "Ödendi" : inst.dueDate < today ? "Gecikti" : paid > 0 ? "Kısmi" : "Bekliyor";
      return { ...inst, paidKurus: paid, status };
    });
}

/** A patient's active plan as the API returns it (amounts in lira). */
export interface PaymentPlanDto {
  id: string;
  contractId?: string;
  total: number;
  downPayment: number;
  installmentCount: number;
  startDate: string;
  notes?: string;
  paid: number;
  remaining: number;
  overdue: number;
  installments: (Omit<AllocatedInstallment, "amountKurus" | "paidKurus"> & { amount: number; paid: number })[];
}

/** A patient with an overdue installment. */
export interface OverduePatient {
  patientId: string;
  patientName: string;
  overdue: number;
  oldestDueDate: string;
}
