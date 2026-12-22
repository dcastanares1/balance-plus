import { AccountIcon } from "../AccountIcon";
import { formatCurrency } from "../../lib/format";

interface HomeSummaryProps {
  grandTotal: number;
  vsLastMonth: { pct: number; positive: boolean } | null;
  places: string[];
  totalsByPlace: Record<string, number>;
  onNewTransaction: () => void;
}

/** Fila de tarjetas de resumen: saldo total + una tarjeta por cuenta. */
export function HomeSummary({
  grandTotal,
  vsLastMonth,
  places,
  totalsByPlace,
  onNewTransaction,
}: HomeSummaryProps) {
  return (
    <section className="home-summary-section" aria-label="Resumen de saldos">
      <div className="home-section-head">
        <h2 className="home-section-title">Resumen</h2>
        <button type="button" className="button" onClick={onNewTransaction}>
          + Nueva transacción
        </button>
      </div>
      <div className="home-summary">
        <article className="home-card home-card--total">
          <p className="home-card-label">Saldo total</p>
          <p className="home-card-value">{formatCurrency(grandTotal)}</p>
          {vsLastMonth != null ? (
            <p className="home-card-caption">
              <span className={`home-delta ${vsLastMonth.positive ? "home-delta--up" : "home-delta--down"}`}>
                <span aria-hidden>{vsLastMonth.positive ? "↑" : "↓"}</span>
                {vsLastMonth.pct.toFixed(1)}%
              </span>
              vs último mes
            </p>
          ) : (
            <p className="home-card-caption">Saldo total en todas las fuentes</p>
          )}
        </article>
        {places.map((place) => {
          const value = totalsByPlace[place] ?? 0;
          return (
            <article key={place} className="home-card">
              <div className="home-card-head">
                <AccountIcon place={place} />
                <p className="home-card-label">{place}</p>
              </div>
              <p className={`home-card-value ${value < 0 ? "home-card-value--neg" : ""}`}>
                {formatCurrency(value)}
              </p>
              <p className="home-card-caption">Saldo de la cuenta</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
