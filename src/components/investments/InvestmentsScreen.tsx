import { useMemo, useState } from "react";
import type { InvestmentTransaction, InvestmentValuation } from "../../types";
import { formatCurrency } from "../../lib/format";
import {
  buildValuationHistory,
  formatDateAr,
  formatPct,
  formatRate,
  formatUsd,
  hasTransactionsAfter,
  latestValuation,
  returnPct,
  signedArs,
  signedUsd,
  sortTransactions,
  summarizeCapital,
} from "../../lib/investments";
import { Badge, Button, Card, ConfirmModal, EmptyState, PageHeader, PencilIcon, PlusIcon, StatCard, Trash2Icon } from "../ui";
import { TransactionFormModal } from "./TransactionFormModal";
import { ValuationModal } from "./ValuationModal";
import { useInvestments } from "./useInvestments";

type TxModal = { kind: "add" } | { kind: "edit"; transaction: InvestmentTransaction } | null;

const toneOf = (value: number | null) => (value === null || value === 0 ? "neutral" : value > 0 ? "success" : "danger");
const signedUsdText = (value: number) => `${value > 0 ? "+" : ""}${formatUsd(value)}`;

/** Sección "Inversiones": movimientos en pesos con su equivalente en USD, valor manual de la cartera y rendimiento. */
export function InvestmentsScreen() {
  const inv = useInvestments();
  const [txModal, setTxModal] = useState<TxModal>(null);
  const [showValuation, setShowValuation] = useState(false);
  const [txToDelete, setTxToDelete] = useState<InvestmentTransaction | null>(null);
  const [valToDelete, setValToDelete] = useState<InvestmentValuation | null>(null);

  const summary = useMemo(() => summarizeCapital(inv.transactions), [inv.transactions]);
  const latest = useMemo(() => latestValuation(inv.valuations), [inv.valuations]);
  const sorted = useMemo(() => sortTransactions(inv.transactions), [inv.transactions]);
  const history = useMemo(() => buildValuationHistory(inv.valuations, inv.transactions), [inv.valuations, inv.transactions]);

  // El rendimiento compara el valor cargado con el capital aportado HASTA esa fecha.
  const capitalAsOf = latest ? summarizeCapital(inv.transactions, latest.valuedOn).netCapitalUsd : summary.netCapitalUsd;
  const ret = latest ? returnPct(latest.valueUsd, capitalAsOf) : null;
  const gain = latest ? latest.valueUsd - capitalAsOf : null;
  const stale = latest ? hasTransactionsAfter(inv.transactions, latest.valuedOn) : false;

  return (
    <section className="page-section">
      <PageHeader
        title="Inversiones"
        description="Lo que aportaste y cómo rinde tu cartera. El valor de la cartera lo cargás vos cuando quieras: no se calcula solo."
        actions={
          <>
            <Button variant="outline" onClick={() => setShowValuation(true)}>Actualizar valor</Button>
            <Button onClick={() => setTxModal({ kind: "add" })}>
              <PlusIcon /> Nuevo movimiento
            </Button>
          </>
        }
      />

      {inv.loadError && (
        <Card className="ui-banner ui-banner--danger">
          <p>
            No se pudieron cargar las inversiones: {inv.loadError}. ¿Ya corriste el archivo <strong>supabase-investments.sql</strong> en Supabase?
          </p>
          <Button variant="outline" size="sm" onClick={() => void inv.reload()}>Reintentar</Button>
        </Card>
      )}

      {inv.loading && !inv.loadError && <p className="ui-muted">Cargando…</p>}

      {!inv.loading && !inv.loadError && (
        <>
          <div className="ui-stat-grid">
            <StatCard
              label="Capital aportado"
              value={formatUsd(summary.netCapitalUsd)}
              caption={`Depósitos ${formatUsd(summary.depositsUsd)} · Extracciones ${formatUsd(summary.withdrawalsUsd)}`}
            />
            <StatCard
              label="Valor de la cartera"
              value={latest ? formatUsd(latest.valueUsd) : "—"}
              caption={latest ? `Actualizado el ${formatDateAr(latest.valuedOn)}` : "Cargá el valor para ver tu rendimiento"}
            />
            <StatCard
              label="Rendimiento"
              value={formatPct(ret)}
              valueClassName={ret === null || ret === 0 ? undefined : ret > 0 ? "ui-stat-value--pos" : "ui-stat-value--neg"}
              caption={
                gain !== null && ret !== null ? (
                  <>
                    <Badge tone={toneOf(gain)}>{signedUsdText(gain)}</Badge> sobre <span className="nowrap">{formatUsd(capitalAsOf)}</span> aportados
                  </>
                ) : (
                  "Se calcula con el valor de la cartera"
                )
              }
            />
          </div>

          {stale && latest && (
            <Card className="ui-banner ui-banner--warning">
              <p>
                Hay movimientos posteriores al último valor de la cartera ({formatDateAr(latest.valuedOn)}). El rendimiento usa el capital aportado hasta esa fecha: actualizá el valor para incluirlos.
              </p>
              <Button variant="outline" size="sm" onClick={() => setShowValuation(true)}>Actualizar valor</Button>
            </Card>
          )}

          {sorted.length === 0 ? (
            <EmptyState
              title="Todavía no cargaste movimientos"
              description="Registrá tus depósitos y extracciones en pesos con el dólar MEP del día, y la app calcula el equivalente en dólares."
              action={<Button onClick={() => setTxModal({ kind: "add" })}><PlusIcon /> Nuevo movimiento</Button>}
            />
          ) : (
            <Card className="ui-table-card">
              <div className="ui-table-wrap">
                <table className="ui-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Tipo</th>
                      <th className="num">Monto (AR$)</th>
                      <th className="num">Dólar MEP (cierre)</th>
                      <th className="num">Equivalente (USD)</th>
                      <th aria-label="Acciones" />
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.map((tx) => (
                      <tr key={tx.id}>
                        <td>
                          {formatDateAr(tx.date)}
                          {tx.note && <span className="ui-table-note">{tx.note}</span>}
                        </td>
                        <td>
                          <Badge tone={tx.type === "deposit" ? "success" : "warning"}>{tx.type === "deposit" ? "Depósito" : "Extracción"}</Badge>
                        </td>
                        <td className="num">{formatCurrency(signedArs(tx))}</td>
                        <td className="num">{formatRate(tx.mepRate)}</td>
                        <td className="num ui-table-strong">{formatUsd(signedUsd(tx))}</td>
                        <td className="ui-table-actions">
                          <Button variant="ghost" size="icon" onClick={() => setTxModal({ kind: "edit", transaction: tx })} aria-label={`Editar movimiento del ${formatDateAr(tx.date)}`} title="Editar">
                            <PencilIcon />
                          </Button>
                          <Button variant="ghost" size="icon" className="ui-btn--danger-hover" onClick={() => setTxToDelete(tx)} aria-label={`Eliminar movimiento del ${formatDateAr(tx.date)}`} title="Eliminar">
                            <Trash2Icon />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={2}>Total aportado</td>
                      <td className="num">{formatCurrency(summary.netArs)}</td>
                      <td />
                      <td className="num ui-table-strong">{formatUsd(summary.netCapitalUsd)}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </Card>
          )}

          {history.length > 0 && (
            <section className="ui-subsection">
              <h3 className="ui-subsection-title">Historial de valuaciones</h3>
              <Card className="ui-table-card">
                <div className="ui-table-wrap">
                  <table className="ui-table">
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        <th className="num">Valor de la cartera</th>
                        <th className="num">Capital aportado</th>
                        <th className="num">Resultado</th>
                        <th className="num">Rendimiento</th>
                        <th aria-label="Acciones" />
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((point) => (
                        <tr key={point.valuation.id}>
                          <td>
                            {formatDateAr(point.valuation.valuedOn)}
                            {point.valuation.note && <span className="ui-table-note">{point.valuation.note}</span>}
                          </td>
                          <td className="num ui-table-strong">{formatUsd(point.valuation.valueUsd)}</td>
                          <td className="num">{formatUsd(point.capitalUsd)}</td>
                          <td className="num">{signedUsdText(point.gainUsd)}</td>
                          <td className="num">
                            <Badge tone={toneOf(point.returnPct)}>{formatPct(point.returnPct)}</Badge>
                          </td>
                          <td className="ui-table-actions">
                            <Button variant="ghost" size="icon" className="ui-btn--danger-hover" onClick={() => setValToDelete(point.valuation)} aria-label={`Eliminar valuación del ${formatDateAr(point.valuation.valuedOn)}`} title="Eliminar">
                              <Trash2Icon />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </section>
          )}
        </>
      )}

      {txModal && (
        <TransactionFormModal
          transaction={txModal.kind === "edit" ? txModal.transaction : undefined}
          onSubmit={(values) => (txModal.kind === "edit" ? inv.updateTransaction(txModal.transaction.id, values) : inv.addTransaction(values))}
          onClose={() => setTxModal(null)}
        />
      )}

      {showValuation && (
        <ValuationModal
          transactions={inv.transactions}
          valuations={inv.valuations}
          latest={latest}
          onSubmit={inv.saveValuation}
          onClose={() => setShowValuation(false)}
        />
      )}

      {txToDelete && (
        <ConfirmModal title="Eliminar movimiento" confirmLabel="Eliminar" onConfirm={() => inv.deleteTransaction(txToDelete.id)} onClose={() => setTxToDelete(null)}>
          <p>
            ¿Eliminar el {txToDelete.type === "deposit" ? "depósito" : "retiro"} del <strong>{formatDateAr(txToDelete.date)}</strong> por{" "}
            <strong>{formatCurrency(txToDelete.amountArs)}</strong> ({formatUsd(signedUsd(txToDelete))})? El capital aportado y el rendimiento se recalculan. No se puede deshacer.
          </p>
        </ConfirmModal>
      )}

      {valToDelete && (
        <ConfirmModal title="Eliminar valuación" confirmLabel="Eliminar" onConfirm={() => inv.deleteValuation(valToDelete.id)} onClose={() => setValToDelete(null)}>
          <p>
            ¿Eliminar el valor de <strong>{formatUsd(valToDelete.valueUsd)}</strong> cargado el <strong>{formatDateAr(valToDelete.valuedOn)}</strong>?
          </p>
        </ConfirmModal>
      )}
    </section>
  );
}
