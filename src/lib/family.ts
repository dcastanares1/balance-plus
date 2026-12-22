import type { FamilyFinancingInstallment, FamilyFinancingItem, FamilyMonthSummary, FamilyMonthSummaryStatus } from "../types";
import { formatCurrency, todayIso } from "./format";

export function familyMonthKey(year: number, month: number): number {
  return year * 12 + month;
}

export function summarizeFamilyMonthInstallments(
  installments: FamilyFinancingInstallment[],
  year: number,
  month: number,
): Pick<FamilyMonthSummary, "total" | "paidCount" | "count" | "status"> {
  const monthInstallments = installments.filter((inst) => {
    const [dueYear, dueMonth] = inst.dueDate.split("-").map(Number);
    return dueYear === year && dueMonth === month;
  });
  const total = monthInstallments.reduce((sum, inst) => sum + inst.amount, 0);
  const paidCount = monthInstallments.filter((inst) => inst.isPaid).length;
  const count = monthInstallments.length;
  let status: FamilyMonthSummaryStatus = "empty";
  if (count === 0) status = "empty";
  else if (paidCount === count) status = "paid";
  else if (paidCount === 0) status = "pending";
  else status = "partial";
  return { total, paidCount, count, status };
}

export function getFamilyMonthStatusLabel(row: Pick<FamilyMonthSummary, "status" | "paidCount" | "count">): string {
  if (row.status === "paid") return "Pagado";
  if (row.status === "pending") return "Pendiente";
  if (row.status === "partial") return `Parcial · ${row.paidCount}/${row.count}`;
  return "—";
}

export function getDueDateForInstallment(purchaseDate: string, installmentNumber: number): string {
  const [year, month] = purchaseDate.split("-").map(Number);
  const due = new Date(year, month - 1 + installmentNumber, 1);
  const yyyy = due.getFullYear();
  const mm = String(due.getMonth() + 1).padStart(2, "0");
  return `${yyyy}-${mm}-01`;
}

export function splitIntoInstallments(total: number, count: number): number[] {
  if (count < 1) return [];
  const totalCents = Math.round(total * 100);
  const base = Math.floor(totalCents / count);
  const remainder = totalCents % count;
  return Array.from({ length: count }, (_, i) => (base + (i < remainder ? 1 : 0)) / 100);
}

export function mapRowToFamilyItem(row: {
  id: string;
  name: string;
  total_amount: number;
  purchase_date: string;
  notes: string | null;
  installment_count: number;
  status: string;
  created_at: string;
  completed_at: string | null;
}): FamilyFinancingItem {
  return {
    id: String(row.id),
    name: row.name,
    totalAmount: Number(row.total_amount),
    purchaseDate: row.purchase_date,
    notes: row.notes,
    installmentCount: Number(row.installment_count),
    status: row.status === "completed" ? "completed" : "in_progress",
    createdAt: row.created_at,
    completedAt: row.completed_at,
  };
}

export function mapRowToFamilyInstallment(
  row: {
    id: string;
    item_id: string;
    installment_number: number;
    amount: number;
    due_date?: string | null;
    is_paid: boolean;
    paid_at: string | null;
    created_at: string;
  },
  purchaseDate?: string,
): FamilyFinancingInstallment {
  const dueDate =
    row.due_date ??
    (purchaseDate ? getDueDateForInstallment(purchaseDate, Number(row.installment_number)) : todayIso());
  return {
    id: String(row.id),
    itemId: String(row.item_id),
    installmentNumber: Number(row.installment_number),
    amount: Number(row.amount),
    dueDate,
    isPaid: Boolean(row.is_paid),
    paidAt: row.paid_at,
    createdAt: row.created_at,
  };
}

export function computeInstallmentRedistribution(
  item: FamilyFinancingItem,
  allInstallments: FamilyFinancingInstallment[],
  editedInstallmentId: string,
  newAmount: number,
): { updates: Array<{ id: string; amount: number }> } | { error: string } {
  const installments = allInstallments
    .filter((inst) => inst.itemId === item.id)
    .sort((a, b) => a.installmentNumber - b.installmentNumber);
  const edited = installments.find((inst) => inst.id === editedInstallmentId);
  if (!edited) return { error: "Cuota no encontrada." };
  if (edited.isPaid) return { error: "No se puede editar una cuota ya pagada." };

  const paidTotal = installments.filter((inst) => inst.isPaid).reduce((sum, inst) => sum + inst.amount, 0);
  const priorUnpaidTotal = installments
    .filter((inst) => !inst.isPaid && inst.installmentNumber < edited.installmentNumber)
    .reduce((sum, inst) => sum + inst.amount, 0);
  const allocated = paidTotal + priorUnpaidTotal + newAmount;
  const remaining = Math.round((item.totalAmount - allocated) * 100) / 100;

  if (remaining < -0.001) {
    const maxAmount = Math.round((item.totalAmount - paidTotal - priorUnpaidTotal) * 100) / 100;
    return {
      error: `El monto excede el total del item. Máximo para esta cuota: ${formatCurrency(maxAmount)}.`,
    };
  }

  const subsequent = installments.filter(
    (inst) => !inst.isPaid && inst.installmentNumber > edited.installmentNumber,
  );
  const subsequentAmounts =
    subsequent.length > 0 ? splitIntoInstallments(Math.max(0, remaining), subsequent.length) : [];

  return {
    updates: [
      { id: edited.id, amount: newAmount },
      ...subsequent.map((inst, idx) => ({ id: inst.id, amount: subsequentAmounts[idx] })),
    ],
  };
}
