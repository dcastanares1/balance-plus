import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import type { InvestmentTransaction, InvestmentTransactionType } from "../../types";
import { formatAmountForInput, parseAmountInput } from "../../lib/amountInput";
import { formatUsd } from "../../lib/investments";
import { todayIso } from "../../lib/format";
import type { OpResult } from "../../lib/opResult";
import { Button, useEscapeKey } from "../ui";
import type { TransactionInput } from "./useInvestments";

interface TransactionFormModalProps {
  /** Si viene un movimiento, el modal edita; si no, agrega uno nuevo. */
  transaction?: InvestmentTransaction;
  onSubmit: (values: TransactionInput) => Promise<OpResult>;
  onClose: () => void;
}

/** Lee un monto positivo; devuelve null si está vacío, es inválido o es cero. */
const positiveAmount = (text: string): number | null => {
  const parsed = parseAmountInput(text);
  return parsed.kind === "ok" && parsed.value > 0 ? parsed.value : null;
};

export function TransactionFormModal({ transaction, onSubmit, onClose }: TransactionFormModalProps) {
  const [date, setDate] = useState(transaction?.date ?? todayIso());
  const [type, setType] = useState<InvestmentTransactionType>(transaction?.type ?? "deposit");
  const [amountText, setAmountText] = useState(transaction ? formatAmountForInput(transaction.amountArs) : "");
  const [rateText, setRateText] = useState(transaction ? formatAmountForInput(transaction.mepRate) : "");
  const [note, setNote] = useState(transaction?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEscapeKey(onClose);

  const amount = positiveAmount(amountText);
  const rate = positiveAmount(rateText);
  const previewUsd = amount !== null && rate !== null ? (amount / rate) * (type === "withdrawal" ? -1 : 1) : null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!date) return setError("Elegí una fecha.");
    if (amount === null) return setError("Ingresá un monto en pesos mayor a cero. Ejemplo: 340000 o 340.000,50");
    if (rate === null) return setError("Ingresá el dólar MEP de cierre, mayor a cero. Ejemplo: 1565,25");
    setSaving(true);
    setError(null);
    const result = await onSubmit({ date, type, amountArs: amount, mepRate: rate, note: note.trim() === "" ? null : note.trim() });
    setSaving(false);
    if (result.ok) onClose();
    else setError(result.error);
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="inv-tx-title" onClick={onClose}>
      <div className="modal modal-fx" onClick={(event) => event.stopPropagation()}>
        <h2 id="inv-tx-title" className="modal-title">{transaction ? "Editar movimiento" : "Nuevo movimiento"}</h2>
        <form onSubmit={handleSubmit}>
          <div className="inv-form-grid">
            <div className="field">
              <div className="field-label-row"><label className="field-label" htmlFor="inv-date">Fecha</label></div>
              <input id="inv-date" type="date" className="input" value={date} onChange={(e: ChangeEvent<HTMLInputElement>) => { setDate(e.target.value); setError(null); }} />
            </div>
            <div className="field">
              <div className="field-label-row"><label className="field-label" htmlFor="inv-type">Tipo</label></div>
              <select id="inv-type" className="input" value={type} onChange={(e: ChangeEvent<HTMLSelectElement>) => { setType(e.target.value as InvestmentTransactionType); setError(null); }}>
                <option value="deposit">Depósito</option>
                <option value="withdrawal">Extracción</option>
              </select>
            </div>
          </div>
          <div className="inv-form-grid">
            <div className="field">
              <div className="field-label-row"><label className="field-label" htmlFor="inv-amount">Monto (AR$)</label></div>
              <input id="inv-amount" className="input" inputMode="decimal" value={amountText} placeholder="340000" onChange={(e: ChangeEvent<HTMLInputElement>) => { setAmountText(e.target.value); setError(null); }} />
            </div>
            <div className="field">
              <div className="field-label-row"><label className="field-label" htmlFor="inv-rate">Dólar MEP (cierre)</label></div>
              <input id="inv-rate" className="input" inputMode="decimal" value={rateText} placeholder="1565,25" onChange={(e: ChangeEvent<HTMLInputElement>) => { setRateText(e.target.value); setError(null); }} />
            </div>
          </div>
          <p className="inv-preview" aria-live="polite">
            Equivalente: <strong>{previewUsd === null ? "—" : formatUsd(previewUsd)}</strong>
          </p>
          <div className="field">
            <div className="field-label-row">
              <label className="field-label" htmlFor="inv-note">Nota</label>
              <span className="field-hint">Opcional</span>
            </div>
            <input id="inv-note" className="input" value={note} placeholder="Ej. aporte mensual" onChange={(e: ChangeEvent<HTMLInputElement>) => { setNote(e.target.value); setError(null); }} />
          </div>
          {error && <p className="error-text" role="alert">{error}</p>}
          <div className="modal-actions">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar"}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
