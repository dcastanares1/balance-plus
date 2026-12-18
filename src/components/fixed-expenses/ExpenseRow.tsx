import { useEffect, useState } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";
import type { FixedExpense } from "../../types";
import { formatAmountForInput, parseAmountInput } from "../../lib/fixedExpenses";
import { Badge, Button, CheckIcon, PencilIcon, cx } from "../ui";
import type { OpResult } from "./useFixedExpenses";

interface ExpenseRowProps {
  expense: FixedExpense;
  amount: number | null;
  onSave: (expenseId: number, amount: number | null) => Promise<OpResult>;
  onEdit: (expense: FixedExpense) => void;
}

type Status = "idle" | "saving" | "saved" | "invalid" | "error";

const toText = (amount: number | null) => (amount === null ? "" : formatAmountForInput(amount));

/** Una fila: nombre del gasto y monto editable del mes (se guarda al salir del campo o con Enter). */
export function ExpenseRow({ expense, amount, onSave, onEdit }: ExpenseRowProps) {
  const [text, setText] = useState(toText(amount));
  const [status, setStatus] = useState<Status>("idle");
  const [errorText, setErrorText] = useState<string | null>(null);

  // Si el monto cambia desde afuera (por ejemplo, "Copiar del mes anterior"), refrescamos el campo.
  useEffect(() => {
    setText(toText(amount));
  }, [amount]);

  useEffect(() => {
    if (status !== "saved") return;
    const timer = window.setTimeout(() => setStatus("idle"), 1500);
    return () => window.clearTimeout(timer);
  }, [status]);

  const commit = async () => {
    const parsed = parseAmountInput(text);
    if (parsed.kind === "invalid") {
      setStatus("invalid");
      return;
    }
    const next = parsed.kind === "empty" ? null : parsed.value;
    if (next === amount) {
      setText(toText(next));
      setStatus("idle");
      return;
    }
    setStatus("saving");
    const result = await onSave(expense.id, next);
    if (result.ok) {
      setErrorText(null);
      setStatus("saved");
    } else {
      setErrorText(result.error);
      setStatus("error");
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") event.currentTarget.blur();
    if (event.key === "Escape") {
      setText(toText(amount));
      setStatus("idle");
      event.currentTarget.blur();
    }
  };

  const hasProblem = status === "invalid" || status === "error";

  return (
    <div className={cx("fx-row", !expense.isActive && "fx-row--archived")}>
      <div className="fx-row-name">
        <span className="fx-row-title">
          {expense.name}
          {!expense.isActive && <Badge tone="neutral">Archivado</Badge>}
        </span>
        {expense.note && <span className="fx-row-note">{expense.note}</span>}
        {status === "invalid" && <span className="fx-row-error">Monto inválido. Ejemplo: 25000 o 25.000,50</span>}
        {status === "error" && <span className="fx-row-error">No se pudo guardar: {errorText}</span>}
      </div>
      <span className="fx-row-status" aria-live="polite">
        {status === "saving" && "Guardando…"}
        {status === "saved" && (
          <>
            <CheckIcon size={14} /> Guardado
          </>
        )}
      </span>
      <input
        type="text"
        inputMode="decimal"
        className={cx("input", "fx-amount", hasProblem && "input-error")}
        value={text}
        placeholder="0,00"
        aria-label={`Monto de ${expense.name}`}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          setText(event.target.value);
          if (status === "invalid" || status === "error") setStatus("idle");
        }}
        onBlur={() => void commit()}
        onKeyDown={handleKeyDown}
      />
      <Button variant="ghost" size="icon" onClick={() => onEdit(expense)} aria-label={`Editar ${expense.name}`} title="Editar">
        <PencilIcon />
      </Button>
    </div>
  );
}
