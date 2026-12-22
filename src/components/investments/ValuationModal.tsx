import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import type { InvestmentTransaction, InvestmentValuation } from "../../types";
import { formatAmountForInput, parseAmountInput } from "../../lib/amountInput";
import { formatDateAr, formatPct, formatUsd, returnPct, summarizeCapital } from "../../lib/investments";
import { todayIso } from "../../lib/format";
import type { OpResult } from "../../lib/opResult";
import { Button, useEscapeKey } from "../ui";
import type { ValuationInput } from "./useInvestments";

interface ValuationModalProps {
  transactions: InvestmentTransaction[];
  valuations: InvestmentValuation[];
  /** Último valor cargado: se usa como punto de partida en el campo. */
  latest: InvestmentValuation | null;
  onSubmit: (values: ValuationInput) => Promise<OpResult>;
  onClose: () => void;
}

/** Carga a mano el valor de la cartera en una fecha. */
export function ValuationModal({ transactions, valuations, latest, onSubmit, onClose }: ValuationModalProps) {
  const [date, setDate] = useState(todayIso());
  const [valueText, setValueText] = useState(latest ? formatAmountForInput(latest.valueUsd) : "");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEscapeKey(onClose);

  const parsed = parseAmountInput(valueText);
  const value = parsed.kind === "ok" ? parsed.value : null;
  const capital = date ? summarizeCapital(transactions, date).netCapitalUsd : 0;
  const ret = value !== null ? returnPct(value, capital) : null;
  const replacing = valuations.some((v) => v.valuedOn === date);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!date) return setError("Elegí una fecha.");
    if (value === null) return setError("Ingresá el valor de la cartera en dólares. Ejemplo: 1110,52");
    setSaving(true);
    setError(null);
    const result = await onSubmit({ valuedOn: date, valueUsd: value, note: note.trim() === "" ? null : note.trim() });
    setSaving(false);
    if (result.ok) onClose();
    else setError(result.error);
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="inv-val-title" onClick={onClose}>
      <div className="modal modal-fx" onClick={(event) => event.stopPropagation()}>
        <h2 id="inv-val-title" className="modal-title">Actualizar valor de la cartera</h2>
        <form onSubmit={handleSubmit}>
          <div className="field">
            <div className="field-label-row"><label className="field-label" htmlFor="inv-val-date">Fecha</label></div>
            <input id="inv-val-date" type="date" className="input" value={date} onChange={(e: ChangeEvent<HTMLInputElement>) => { setDate(e.target.value); setError(null); }} />
          </div>
          <div className="field">
            <div className="field-label-row"><label className="field-label" htmlFor="inv-val-value">Valor de la cartera (US$)</label></div>
            <input id="inv-val-value" className="input" inputMode="decimal" value={valueText} placeholder="1110,52" autoFocus onChange={(e: ChangeEvent<HTMLInputElement>) => { setValueText(e.target.value); setError(null); }} />
          </div>
          <div className="field">
            <div className="field-label-row">
              <label className="field-label" htmlFor="inv-val-note">Nota</label>
              <span className="field-hint">Opcional</span>
            </div>
            <input id="inv-val-note" className="input" value={note} placeholder="Ej. después de la suba del dólar" onChange={(e: ChangeEvent<HTMLInputElement>) => { setNote(e.target.value); setError(null); }} />
          </div>
          <p className="inv-preview" aria-live="polite">
            Capital aportado al {date ? formatDateAr(date) : "—"}: <strong>{formatUsd(capital)}</strong>
            {" · "}Rendimiento: <strong>{formatPct(ret)}</strong>
          </p>
          {replacing && <p className="field-hint">Ya hay un valor cargado para esa fecha: se va a reemplazar.</p>}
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
