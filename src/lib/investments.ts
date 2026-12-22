import type { InvestmentTransaction, InvestmentValuation } from "../types";

/* Funciones puras para Inversiones (sin React ni Supabase): fáciles de probar. */

/** Dólares que representa un movimiento (con signo: los depósitos suman, las extracciones restan). Sin redondear. */
export function signedUsd(tx: InvestmentTransaction): number {
  const usd = tx.amountArs / tx.mepRate;
  return tx.type === "withdrawal" ? -usd : usd;
}

/** Pesos del movimiento con signo. */
export function signedArs(tx: InvestmentTransaction): number {
  return tx.type === "withdrawal" ? -tx.amountArs : tx.amountArs;
}

export interface CapitalSummary {
  depositsUsd: number;
  /** Total retirado, como número positivo. */
  withdrawalsUsd: number;
  /** Capital aportado neto: depósitos menos extracciones, en dólares. */
  netCapitalUsd: number;
  netArs: number;
  count: number;
}

/** Resumen del capital aportado. Con `upToDate` (YYYY-MM-DD) solo cuenta movimientos hasta esa fecha inclusive. */
export function summarizeCapital(txs: InvestmentTransaction[], upToDate?: string): CapitalSummary {
  let depositsUsd = 0;
  let withdrawalsUsd = 0;
  let netArs = 0;
  let count = 0;
  for (const tx of txs) {
    if (upToDate !== undefined && tx.date > upToDate) continue;
    count += 1;
    netArs += signedArs(tx);
    const usd = signedUsd(tx);
    if (usd >= 0) depositsUsd += usd;
    else withdrawalsUsd += -usd;
  }
  return { depositsUsd, withdrawalsUsd, netCapitalUsd: depositsUsd - withdrawalsUsd, netArs, count };
}

/** Rendimiento en % sobre lo aportado: (valor − capital) / capital. Devuelve null si no hay capital positivo. */
export function returnPct(valueUsd: number, capitalUsd: number): number | null {
  if (!(capitalUsd > 0)) return null;
  return ((valueUsd - capitalUsd) / capitalUsd) * 100;
}

/** La valuación más reciente (por fecha; a igual fecha, la última cargada). */
export function latestValuation(valuations: InvestmentValuation[]): InvestmentValuation | null {
  let best: InvestmentValuation | null = null;
  for (const v of valuations) {
    if (best === null || v.valuedOn > best.valuedOn || (v.valuedOn === best.valuedOn && v.id > best.id)) best = v;
  }
  return best;
}

export interface ValuationPoint {
  valuation: InvestmentValuation;
  /** Capital aportado hasta la fecha de la valuación. */
  capitalUsd: number;
  gainUsd: number;
  returnPct: number | null;
}

/** Historial de valuaciones (la más nueva primero), cada una medida contra el capital aportado hasta su fecha. */
export function buildValuationHistory(valuations: InvestmentValuation[], txs: InvestmentTransaction[]): ValuationPoint[] {
  return [...valuations]
    .sort((a, b) => (a.valuedOn !== b.valuedOn ? (a.valuedOn < b.valuedOn ? 1 : -1) : b.id - a.id))
    .map((valuation) => {
      const capitalUsd = summarizeCapital(txs, valuation.valuedOn).netCapitalUsd;
      return { valuation, capitalUsd, gainUsd: valuation.valueUsd - capitalUsd, returnPct: returnPct(valuation.valueUsd, capitalUsd) };
    });
}

export function hasTransactionsAfter(txs: InvestmentTransaction[], date: string): boolean {
  return txs.some((tx) => tx.date > date);
}

/** Movimientos del más nuevo al más viejo. */
export function sortTransactions(txs: InvestmentTransaction[]): InvestmentTransaction[] {
  return [...txs].sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : b.id - a.id));
}

/* ---------- Formato ---------- */

const twoDecimals = (value: number) => Math.abs(value).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "US$ 1,185.30" / "-US$ 9.59" */
export function formatUsd(value: number): string {
  return `${value < 0 && Math.round(Math.abs(value) * 100) > 0 ? "-" : ""}US$ ${twoDecimals(value)}`;
}

/** "+3.20%" / "-6.31%" / "—" cuando no se puede calcular. */
export function formatPct(value: number | null): string {
  if (value === null) return "—";
  const rounded = Math.round(value * 100) / 100;
  return `${rounded > 0 ? "+" : ""}${rounded.toFixed(2)}%`;
}

/** 2026-11-02 -> 02/11/2026 (como en tu planilla). */
export function formatDateAr(iso: string): string {
  const [year, month, day] = iso.split("-");
  return year && month && day ? `${day}/${month}/${year}` : iso;
}

/** Tipo de cambio para mostrar: hasta 4 decimales, sin ceros de más (mínimo 2). */
export function formatRate(value: number): string {
  return value.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
}
