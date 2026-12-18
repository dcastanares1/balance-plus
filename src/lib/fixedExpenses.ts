import type { FixedExpense, FixedExpenseAmount, FixedExpenseCategory } from "../types";

/* Funciones puras (sin React ni Supabase) para Gastos Fijos: fáciles de probar. */

export interface YearMonth {
  year: number;
  month: number; // 1-12
}

export function shiftMonth(ym: YearMonth, delta: number): YearMonth {
  const index = ym.year * 12 + (ym.month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

const amountKey = (expenseId: number, ym: YearMonth) => `${expenseId}:${ym.year}-${ym.month}`;

export function buildAmountIndex(amounts: FixedExpenseAmount[]): Map<string, number> {
  const index = new Map<string, number>();
  for (const row of amounts) index.set(amountKey(row.expenseId, row), row.amount);
  return index;
}

export function getAmount(index: Map<string, number>, expenseId: number, ym: YearMonth): number | null {
  const value = index.get(amountKey(expenseId, ym));
  return value === undefined ? null : value;
}

/** Suma de todo lo cargado en un mes (incluye gastos archivados que tengan monto). */
export function monthTotal(amounts: FixedExpenseAmount[], ym: YearMonth): number {
  return amounts.filter((a) => a.year === ym.year && a.month === ym.month).reduce((sum, a) => sum + a.amount, 0);
}

export function monthHasData(amounts: FixedExpenseAmount[], ym: YearMonth): boolean {
  return amounts.some((a) => a.year === ym.year && a.month === ym.month);
}

export interface MonthRow {
  expense: FixedExpense;
  amount: number | null;
}

export interface MonthGroup {
  category: FixedExpenseCategory;
  rows: MonthRow[];
  subtotal: number;
}

export interface MonthView {
  groups: MonthGroup[];
  total: number;
  filledCount: number;
  rowCount: number;
}

/**
 * Vista de un mes: gastos agrupados por categoría.
 * Un gasto se muestra si está activo o si tiene monto cargado en ese mes (así los meses pasados no cambian).
 */
export function buildMonthView(
  categories: FixedExpenseCategory[],
  expenses: FixedExpense[],
  amounts: FixedExpenseAmount[],
  ym: YearMonth
): MonthView {
  const index = buildAmountIndex(amounts);
  const groups: MonthGroup[] = categories.map((category) => {
    const rows = expenses
      .filter((e) => e.categoryId === category.id)
      .map((expense) => ({ expense, amount: getAmount(index, expense.id, ym) }))
      .filter((row) => row.expense.isActive || row.amount !== null);
    const subtotal = rows.reduce((sum, row) => sum + (row.amount ?? 0), 0);
    return { category, rows, subtotal };
  });
  const allRows = groups.flatMap((g) => g.rows);
  return {
    groups,
    total: groups.reduce((sum, g) => sum + g.subtotal, 0),
    filledCount: allRows.filter((r) => r.amount !== null).length,
    rowCount: allRows.length,
  };
}

/** Proyección simple del mes siguiente: repetir los montos de este mes, solo de gastos activos. */
export function projectNextMonthTotal(expenses: FixedExpense[], amounts: FixedExpenseAmount[], ym: YearMonth): number {
  const active = new Set(expenses.filter((e) => e.isActive).map((e) => e.id));
  return amounts
    .filter((a) => a.year === ym.year && a.month === ym.month && active.has(a.expenseId))
    .reduce((sum, a) => sum + a.amount, 0);
}

/** Promedio de los totales de los últimos `n` meses (incluido el actual) que tengan datos. */
export function averageRecentMonths(
  amounts: FixedExpenseAmount[],
  ym: YearMonth,
  n: number
): { average: number; months: number } | null {
  let sum = 0;
  let months = 0;
  for (let k = 0; k < n; k++) {
    const current = shiftMonth(ym, -k);
    if (!monthHasData(amounts, current)) continue;
    sum += monthTotal(amounts, current);
    months += 1;
  }
  return months === 0 ? null : { average: sum / months, months };
}

/** Qué montos se completarían copiando del mes anterior: solo gastos activos que hoy están vacíos. */
export function planCopyFromPrevious(
  expenses: FixedExpense[],
  amounts: FixedExpenseAmount[],
  ym: YearMonth
): Array<{ expenseId: number; amount: number }> {
  const index = buildAmountIndex(amounts);
  const prev = shiftMonth(ym, -1);
  const plan: Array<{ expenseId: number; amount: number }> = [];
  for (const expense of expenses) {
    if (!expense.isActive) continue;
    if (getAmount(index, expense.id, ym) !== null) continue;
    const previous = getAmount(index, expense.id, prev);
    if (previous !== null) plan.push({ expenseId: expense.id, amount: previous });
  }
  return plan;
}

export type ParsedAmount = { kind: "empty" } | { kind: "ok"; value: number } | { kind: "invalid" };

/**
 * Interpreta lo que se escribe en un campo de monto.
 * Acepta "1234,56", "1.234,56", "1,234.56", "12.5", "$ 1 500". Con un solo separador y exactamente
 * 3 dígitos después (ej. "1.234"), lo toma como separador de miles. No acepta negativos.
 */
export function parseAmountInput(raw: string): ParsedAmount {
  const text = raw.replace(/[\s$]/g, "");
  if (text === "") return { kind: "empty" };
  if (!/^[0-9.,]+$/.test(text)) return { kind: "invalid" };
  const lastDot = text.lastIndexOf(".");
  const lastComma = text.lastIndexOf(",");
  let normalized: string;
  if (lastDot !== -1 && lastComma !== -1) {
    const decimalSep = lastDot > lastComma ? "." : ",";
    const thousandsSep = decimalSep === "." ? "," : ".";
    normalized = text.split(thousandsSep).join("").replace(decimalSep, ".");
  } else if (lastDot !== -1 || lastComma !== -1) {
    const sep = lastDot !== -1 ? "." : ",";
    const parts = text.split(sep);
    const looksLikeThousands = parts.length > 2 || (parts[1].length === 3 && parts[0].length >= 1 && parts[0].length <= 3);
    if (parts.length > 2) {
      if (!parts.slice(1).every((p) => p.length === 3) || parts[0].length > 3 || parts[0].length === 0) return { kind: "invalid" };
      normalized = parts.join("");
    } else if (looksLikeThousands) {
      normalized = parts.join("");
    } else {
      normalized = `${parts[0]}.${parts[1]}`;
    }
  } else {
    normalized = text;
  }
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return { kind: "invalid" };
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return { kind: "invalid" };
  return { kind: "ok", value };
}

/** Texto para mostrar un monto dentro de un campo editable (coma decimal, sin separador de miles). */
export function formatAmountForInput(value: number): string {
  return value.toLocaleString("es-AR", { useGrouping: false, minimumFractionDigits: 0, maximumFractionDigits: 2 });
}
