import type { Entry } from "../../types";
import { formatCurrency, formatDisplayDate } from "../../lib/format";
import { isTransferEntry } from "../../lib/movements";

interface RecentTransactionsProps {
  entries: Entry[];
  limit: number;
  onDelete: (id: number) => void;
  onShowAll: () => void;
}

/** Tabla de transacciones recientes con insignias de tipo. */
export function RecentTransactions({ entries, limit, onDelete, onShowAll }: RecentTransactionsProps) {
  const rows = entries.slice(0, limit);
  return (
    <section className="panel home-transactions">
      <div className="home-section-head">
        <div>
          <h2 className="panel-title">Transacciones recientes</h2>
          <p className="panel-sub-right">Actividad reciente ({entries.length} movimientos)</p>
        </div>
        <button type="button" className="button button-secondary" onClick={onShowAll}>
          Ver todas →
        </button>
      </div>
      <div className="home-table-wrap">
        <table className="home-table">
          <thead>
            <tr>
              <th>Descripción</th>
              <th className="col-hide-sm">Cuenta</th>
              <th className="col-hide-sm">Fecha</th>
              <th>Tipo</th>
              <th className="num">Monto</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="home-table-empty">
                  Todavía no hay movimientos.
                </td>
              </tr>
            )}
            {rows.map((entry) => {
              const positive = entry.amount >= 0;
              const transfer = isTransferEntry(entry);
              const badgeClass = transfer ? "home-badge--transfer" : positive ? "home-badge--in" : "home-badge--out";
              const badgeText = transfer ? "Transferencia" : positive ? "Ingreso" : "Egreso";
              return (
                <tr key={entry.id}>
                  <td className="home-tx-desc">{entry.comment || "Sin descripción"}</td>
                  <td className="col-hide-sm">{entry.place}</td>
                  <td className="col-hide-sm">{formatDisplayDate(entry.date)}</td>
                  <td>
                    <span className={`home-badge ${badgeClass}`}>{badgeText}</span>
                  </td>
                  <td className={`num ${positive ? "home-amount-in" : "home-amount-out"}`}>
                    {positive ? "+" : ""}
                    {formatCurrency(entry.amount)}
                  </td>
                  <td className="home-table-actions">
                    <button type="button" className="btn-delete-inline" onClick={() => onDelete(entry.id)} title="Eliminar">
                      Eliminar
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
