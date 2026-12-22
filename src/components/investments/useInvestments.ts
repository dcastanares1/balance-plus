import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../supabaseClient";
import type { InvestmentTransaction, InvestmentTransactionType, InvestmentValuation } from "../../types";
import { OK, errorMessage, failed, type OpResult } from "../../lib/opResult";

const PAGE_SIZE = 1000; // Supabase devuelve como máximo 1000 filas por consulta

export interface TransactionInput {
  date: string;
  type: InvestmentTransactionType;
  amountArs: number;
  mepRate: number;
  note: string | null;
}

export interface ValuationInput {
  valuedOn: string;
  valueUsd: number;
  note: string | null;
}

const TX_COLUMNS = "id, tx_date, type, amount_ars, mep_rate, note";
const VAL_COLUMNS = "id, valued_on, value_usd, note";

type TxRow = { id: number; tx_date: string; type: InvestmentTransactionType; amount_ars: number | string; mep_rate: number | string; note: string | null };
type ValRow = { id: number; valued_on: string; value_usd: number | string; note: string | null };

const mapTx = (r: TxRow): InvestmentTransaction => ({ id: r.id, date: r.tx_date, type: r.type, amountArs: Number(r.amount_ars), mepRate: Number(r.mep_rate), note: r.note });
const mapVal = (r: ValRow): InvestmentValuation => ({ id: r.id, valuedOn: r.valued_on, valueUsd: Number(r.value_usd), note: r.note });

/** Trae todas las filas de una tabla, de a 1000, para no perder datos cuando haya más. */
async function fetchAll<T>(table: string, columns: string): Promise<{ rows: T[]; error: { message?: string } | null }> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const page = await supabase.from(table).select(columns).order("id", { ascending: true }).range(from, from + PAGE_SIZE - 1);
    if (page.error) return { rows, error: page.error };
    const chunk = (page.data ?? []) as T[];
    rows.push(...chunk);
    if (chunk.length < PAGE_SIZE) return { rows, error: null };
  }
}

/** Carga y modifica Inversiones en Supabase. No toca movimientos de cuentas ni saldos. */
export function useInvestments() {
  const [transactions, setTransactions] = useState<InvestmentTransaction[]>([]);
  const [valuations, setValuations] = useState<InvestmentValuation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const [txs, vals] = await Promise.all([fetchAll<TxRow>("investment_transactions", TX_COLUMNS), fetchAll<ValRow>("investment_valuations", VAL_COLUMNS)]);
    const error = txs.error ?? vals.error;
    if (error) {
      setLoadError(errorMessage(error));
      setLoading(false);
      return;
    }
    setTransactions(txs.rows.map(mapTx));
    setValuations(vals.rows.map(mapVal));
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /* ---------- Movimientos ---------- */
  const toRow = (input: TransactionInput) => ({ tx_date: input.date, type: input.type, amount_ars: input.amountArs, mep_rate: input.mepRate, note: input.note });

  const addTransaction = useCallback(async (input: TransactionInput): Promise<OpResult> => {
    const { data, error } = await supabase.from("investment_transactions").insert(toRow(input)).select(TX_COLUMNS).single();
    if (error || !data) return failed(error);
    setTransactions((prev) => [...prev, mapTx(data as TxRow)]);
    return OK;
  }, []);

  const updateTransaction = useCallback(async (id: number, input: TransactionInput): Promise<OpResult> => {
    const { error } = await supabase.from("investment_transactions").update(toRow(input)).eq("id", id);
    if (error) return failed(error);
    setTransactions((prev) => prev.map((t) => (t.id === id ? { id, ...input } : t)));
    return OK;
  }, []);

  const deleteTransaction = useCallback(async (id: number): Promise<OpResult> => {
    const { error } = await supabase.from("investment_transactions").delete().eq("id", id);
    if (error) return failed(error);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    return OK;
  }, []);

  /* ---------- Valor de la cartera ---------- */
  /** Una valuación por fecha: si ya había una ese día, se reemplaza. */
  const saveValuation = useCallback(async (input: ValuationInput): Promise<OpResult> => {
    const { data, error } = await supabase
      .from("investment_valuations")
      .upsert({ valued_on: input.valuedOn, value_usd: input.valueUsd, note: input.note }, { onConflict: "valued_on" })
      .select(VAL_COLUMNS)
      .single();
    if (error || !data) return failed(error);
    const saved = mapVal(data as ValRow);
    setValuations((prev) => [...prev.filter((v) => v.valuedOn !== saved.valuedOn), saved]);
    return OK;
  }, []);

  const deleteValuation = useCallback(async (id: number): Promise<OpResult> => {
    const { error } = await supabase.from("investment_valuations").delete().eq("id", id);
    if (error) return failed(error);
    setValuations((prev) => prev.filter((v) => v.id !== id));
    return OK;
  }, []);

  return { transactions, valuations, loading, loadError, reload: load, addTransaction, updateTransaction, deleteTransaction, saveValuation, deleteValuation };
}
