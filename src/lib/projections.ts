import type { IncomeProjectionLine, IncomeProjectionMonth } from "../types";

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

/** Un mes de la proyección con su saldo inicial y final ya calculados (saldo corrido entre todos los meses). */
export interface ProjectionMonthRow {
  id: string;
  year: number;
  month: number;
  lines: IncomeProjectionLine[];
  monthDelta: number;
  openingBalance: number;
  endingBalance: number;
}

export interface YearProjectionMonth {
  month: number; // 1-12
  /** El mes cargado, o null si todavía no se agregó a la proyección. */
  row: ProjectionMonthRow | null;
  delta: number;
  /** Saldo al cierre del mes. Los meses sin cargar arrastran el saldo anterior. */
  endingBalance: number;
}

export interface YearProjection {
  year: number;
  openingBalance: number;
  endingBalance: number;
  income: number;
  expenses: number;
  net: number;
  months: YearProjectionMonth[];
  /** true si el saldo inicial del año viene del saldo inicial de la proyección (no hay meses anteriores). */
  openingFromStartingBalance: boolean;
  hasData: boolean;
}

/**
 * Proyección de un año: 12 meses con saldo corrido.
 * El saldo inicial del año es el saldo final del último mes cargado antes de ese año
 * (o el saldo inicial de la proyección si no hay ninguno). Así el cierre de un año pasa al siguiente.
 */
export function buildYearProjection(rows: ProjectionMonthRow[], startingBalance: number, year: number): YearProjection {
  const sorted = [...rows].sort((a, b) => (a.year !== b.year ? a.year - b.year : a.month - b.month));
  const before = sorted.filter((r) => r.year < year);
  const prior = before.length > 0 ? before[before.length - 1] : null;
  const openingBalance = prior ? prior.endingBalance : startingBalance;

  let running = openingBalance;
  let income = 0;
  let expenses = 0;
  const yearRows = sorted.filter((r) => r.year === year);
  const months: YearProjectionMonth[] = [];
  for (let month = 1; month <= 12; month++) {
    const row = yearRows.find((r) => r.month === month) ?? null;
    const delta = row ? row.monthDelta : 0;
    running += delta;
    if (row) {
      for (const line of row.lines) {
        if (line.amount >= 0) income += line.amount;
        else expenses += -line.amount;
      }
    }
    months.push({ month, row, delta, endingBalance: running });
  }
  return {
    year,
    openingBalance,
    endingBalance: running,
    income,
    expenses,
    net: running - openingBalance,
    months,
    openingFromStartingBalance: prior === null,
    hasData: yearRows.length > 0,
  };
}

/** Primer mes (1-12) de un año que todavía no está en la proyección, o null si ya están los 12. */
export function firstMissingMonth(rows: Array<{ year: number; month: number }>, year: number): number | null {
  for (let month = 1; month <= 12; month++) {
    if (!rows.some((r) => r.year === year && r.month === month)) return month;
  }
  return null;
}
