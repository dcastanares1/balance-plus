import type { IncomeProjectionMonth } from "../types";

export function getSuggestedProjectionMonthValue(months: IncomeProjectionMonth[]): string {
  const now = new Date();
  if (months.length === 0) {
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  }
  const sorted = [...months].sort((a, b) => (a.year !== b.year ? a.year - b.year : a.month - b.month));
  const last = sorted[sorted.length - 1];
  const next = new Date(last.year, last.month, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
}
