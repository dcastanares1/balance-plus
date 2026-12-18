import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../supabaseClient";
import type { FixedExpense, FixedExpenseAmount, FixedExpenseCategory } from "../../types";
import { planCopyFromPrevious, type YearMonth } from "../../lib/fixedExpenses";

export type OpResult = { ok: true } | { ok: false; error: string };

const OK: OpResult = { ok: true };
const message = (error: { message?: string } | null | undefined): string => error?.message ?? "Error desconocido";
const failed = (error: { message?: string } | null | undefined): OpResult => ({ ok: false, error: message(error) });

const PAGE_SIZE = 1000; // Supabase devuelve como máximo 1000 filas por consulta

interface ExpenseInput {
  name: string;
  categoryId: number;
  note: string | null;
  isActive: boolean;
}

function mapExpense(row: { id: number; category_id: number; name: string; note: string | null; is_active: boolean; sort_order: number }): FixedExpense {
  return { id: row.id, categoryId: row.category_id, name: row.name, note: row.note, isActive: row.is_active, sortOrder: row.sort_order };
}

function mergeAmounts(current: FixedExpenseAmount[], incoming: FixedExpenseAmount[]): FixedExpenseAmount[] {
  const keyOf = (a: FixedExpenseAmount) => `${a.expenseId}:${a.year}-${a.month}`;
  const map = new Map<string, FixedExpenseAmount>();
  for (const a of current) map.set(keyOf(a), a);
  for (const a of incoming) map.set(keyOf(a), a);
  return Array.from(map.values());
}

/** Carga y modifica Gastos Fijos en Supabase. No toca movimientos ni saldos. */
export function useFixedExpenses() {
  const [categories, setCategories] = useState<FixedExpenseCategory[]>([]);
  const [expenses, setExpenses] = useState<FixedExpense[]>([]);
  const [amounts, setAmounts] = useState<FixedExpenseAmount[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const [cats, exps] = await Promise.all([
      supabase.from("fixed_expense_categories").select("id, name, sort_order").order("sort_order", { ascending: true }).order("id", { ascending: true }),
      supabase.from("fixed_expenses").select("id, category_id, name, note, is_active, sort_order").order("sort_order", { ascending: true }).order("id", { ascending: true }),
    ]);
    // Los montos se piden por páginas para no perder filas cuando haya más de 1000.
    const loadedAmounts: FixedExpenseAmount[] = [];
    let amountsError: { message?: string } | null = null;
    for (let from = 0; ; from += PAGE_SIZE) {
      const page = await supabase
        .from("fixed_expense_amounts")
        .select("id, expense_id, year, month, amount")
        .order("id", { ascending: true })
        .range(from, from + PAGE_SIZE - 1);
      if (page.error) {
        amountsError = page.error;
        break;
      }
      const rows = page.data ?? [];
      for (const r of rows) loadedAmounts.push({ expenseId: r.expense_id, year: r.year, month: r.month, amount: Number(r.amount) });
      if (rows.length < PAGE_SIZE) break;
    }
    const error = cats.error ?? exps.error ?? amountsError;
    if (error) {
      setLoadError(message(error));
      setLoading(false);
      return;
    }
    setCategories((cats.data ?? []).map((r) => ({ id: r.id, name: r.name, sortOrder: r.sort_order })));
    setExpenses((exps.data ?? []).map(mapExpense));
    setAmounts(loadedAmounts);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /* ---------- Categorías ---------- */
  const addCategory = useCallback(
    async (name: string): Promise<OpResult> => {
      const sortOrder = categories.reduce((max, c) => Math.max(max, c.sortOrder), 0) + 1;
      const { data, error } = await supabase.from("fixed_expense_categories").insert({ name, sort_order: sortOrder }).select("id, name, sort_order").single();
      if (error || !data) return failed(error);
      setCategories((prev) => [...prev, { id: data.id, name: data.name, sortOrder: data.sort_order }]);
      return OK;
    },
    [categories]
  );

  const renameCategory = useCallback(async (id: number, name: string): Promise<OpResult> => {
    const { error } = await supabase.from("fixed_expense_categories").update({ name }).eq("id", id);
    if (error) return failed(error);
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, name } : c)));
    return OK;
  }, []);

  const deleteCategory = useCallback(
    async (id: number): Promise<OpResult> => {
      if (expenses.some((e) => e.categoryId === id)) return { ok: false, error: "La categoría todavía tiene gastos." };
      const { error } = await supabase.from("fixed_expense_categories").delete().eq("id", id);
      if (error) return failed(error);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      return OK;
    },
    [expenses]
  );

  /* ---------- Gastos ---------- */
  const nextSortOrder = (categoryId: number, list: FixedExpense[]) =>
    list.filter((e) => e.categoryId === categoryId).reduce((max, e) => Math.max(max, e.sortOrder), 0) + 1;

  const addExpense = useCallback(
    async (input: ExpenseInput): Promise<OpResult> => {
      const { data, error } = await supabase
        .from("fixed_expenses")
        .insert({ category_id: input.categoryId, name: input.name, note: input.note, is_active: input.isActive, sort_order: nextSortOrder(input.categoryId, expenses) })
        .select("id, category_id, name, note, is_active, sort_order")
        .single();
      if (error || !data) return failed(error);
      setExpenses((prev) => [...prev, mapExpense(data)]);
      return OK;
    },
    [expenses]
  );

  const updateExpense = useCallback(
    async (id: number, input: ExpenseInput): Promise<OpResult> => {
      const current = expenses.find((e) => e.id === id);
      const categoryChanged = current != null && current.categoryId !== input.categoryId;
      const sortOrder = categoryChanged ? nextSortOrder(input.categoryId, expenses) : current?.sortOrder ?? 0;
      const { error } = await supabase
        .from("fixed_expenses")
        .update({ category_id: input.categoryId, name: input.name, note: input.note, is_active: input.isActive, sort_order: sortOrder })
        .eq("id", id);
      if (error) return failed(error);
      setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, ...input, sortOrder } : e)));
      return OK;
    },
    [expenses]
  );

  /** Borra el gasto y, por la base de datos, también todos sus montos mensuales. */
  const deleteExpense = useCallback(async (id: number): Promise<OpResult> => {
    const { error } = await supabase.from("fixed_expenses").delete().eq("id", id);
    if (error) return failed(error);
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    setAmounts((prev) => prev.filter((a) => a.expenseId !== id));
    return OK;
  }, []);

  /* ---------- Montos mensuales ---------- */
  /** `amount` en null borra el monto de ese mes. */
  const setAmount = useCallback(async (expenseId: number, ym: YearMonth, amount: number | null): Promise<OpResult> => {
    if (amount === null) {
      const { error } = await supabase.from("fixed_expense_amounts").delete().eq("expense_id", expenseId).eq("year", ym.year).eq("month", ym.month);
      if (error) return failed(error);
      setAmounts((prev) => prev.filter((a) => !(a.expenseId === expenseId && a.year === ym.year && a.month === ym.month)));
      return OK;
    }
    const { error } = await supabase
      .from("fixed_expense_amounts")
      .upsert({ expense_id: expenseId, year: ym.year, month: ym.month, amount }, { onConflict: "expense_id,year,month" });
    if (error) return failed(error);
    setAmounts((prev) => mergeAmounts(prev, [{ expenseId, year: ym.year, month: ym.month, amount }]));
    return OK;
  }, []);

  /** Completa los montos vacíos del mes con los del mes anterior (no pisa lo ya cargado). */
  const copyFromPreviousMonth = useCallback(
    async (ym: YearMonth): Promise<OpResult & { count?: number }> => {
      const plan = planCopyFromPrevious(expenses, amounts, ym);
      if (plan.length === 0) return { ok: true, count: 0 };
      const rows = plan.map((p) => ({ expense_id: p.expenseId, year: ym.year, month: ym.month, amount: p.amount }));
      const { error } = await supabase.from("fixed_expense_amounts").upsert(rows, { onConflict: "expense_id,year,month" });
      if (error) return failed(error);
      setAmounts((prev) => mergeAmounts(prev, plan.map((p) => ({ expenseId: p.expenseId, year: ym.year, month: ym.month, amount: p.amount }))));
      return { ok: true, count: plan.length };
    },
    [expenses, amounts]
  );

  return {
    categories, expenses, amounts, loading, loadError, reload: load,
    addCategory, renameCategory, deleteCategory,
    addExpense, updateExpense, deleteExpense,
    setAmount, copyFromPreviousMonth,
  };
}
