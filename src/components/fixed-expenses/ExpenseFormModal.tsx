import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import type { FixedExpense, FixedExpenseCategory } from "../../types";
import type { OpResult } from "../../lib/opResult";
import { Button, useEscapeKey } from "../ui";

export interface ExpenseFormValues {
  name: string;
  categoryId: number;
  note: string | null;
  isActive: boolean;
}

interface ExpenseFormModalProps {
  /** Si viene un gasto, el modal edita; si no, agrega uno nuevo. */
  expense?: FixedExpense;
  categories: FixedExpenseCategory[];
  allExpenses: FixedExpense[];
  defaultCategoryId?: number;
  onSubmit: (values: ExpenseFormValues) => Promise<OpResult>;
  onDelete?: (expense: FixedExpense) => void;
  onClose: () => void;
}

export function ExpenseFormModal({ expense, categories, allExpenses, defaultCategoryId, onSubmit, onDelete, onClose }: ExpenseFormModalProps) {
  const [name, setName] = useState(expense?.name ?? "");
  const [categoryId, setCategoryId] = useState<number>(expense?.categoryId ?? defaultCategoryId ?? categories[0]?.id ?? 0);
  const [note, setNote] = useState(expense?.note ?? "");
  const [isActive, setIsActive] = useState(expense?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEscapeKey(onClose);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Ingresá un nombre.");
      return;
    }
    const duplicate = allExpenses.some(
      (e) => e.categoryId === categoryId && e.id !== expense?.id && e.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setError("Ya existe un gasto con ese nombre en esta categoría.");
      return;
    }
    setSaving(true);
    setError(null);
    const result = await onSubmit({ name: trimmed, categoryId, note: note.trim() === "" ? null : note.trim(), isActive });
    setSaving(false);
    if (result.ok) onClose();
    else setError(result.error);
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="fx-expense-title" onClick={onClose}>
      <div className="modal modal-fx" onClick={(event) => event.stopPropagation()}>
        <h2 id="fx-expense-title" className="modal-title">
          {expense ? "Editar gasto" : "Nuevo gasto"}
        </h2>
        <form onSubmit={handleSubmit}>
          <div className="field">
            <div className="field-label-row">
              <label className="field-label" htmlFor="fx-name">Nombre</label>
            </div>
            <input id="fx-name" className="input" value={name} placeholder="Ej. Edesur" autoFocus onChange={(e: ChangeEvent<HTMLInputElement>) => { setName(e.target.value); setError(null); }} />
          </div>
          <div className="field">
            <div className="field-label-row">
              <label className="field-label" htmlFor="fx-category">Categoría</label>
            </div>
            <select id="fx-category" className="input" value={categoryId} onChange={(e: ChangeEvent<HTMLSelectElement>) => { setCategoryId(Number(e.target.value)); setError(null); }}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <div className="field-label-row">
              <label className="field-label" htmlFor="fx-note">Nota</label>
              <span className="field-hint">Opcional</span>
            </div>
            <input id="fx-note" className="input" value={note} placeholder="Ej. vence el día 10" onChange={(e: ChangeEvent<HTMLInputElement>) => { setNote(e.target.value); setError(null); }} />
          </div>
          <label className="fx-check">
            <input type="checkbox" checked={isActive} onChange={(e: ChangeEvent<HTMLInputElement>) => { setIsActive(e.target.checked); setError(null); }} />
            <span>
              <strong>Activo</strong>
              <span className="fx-check-hint">Si lo desmarcás, deja de aparecer en los meses nuevos pero conserva su historial.</span>
            </span>
          </label>
          {error && <p className="error-text" role="alert">{error}</p>}
          <div className="modal-actions fx-modal-actions">
            {expense && onDelete && (
              <Button variant="ghost" className="ui-btn--danger-hover fx-delete-left" onClick={() => onDelete(expense)}>
                Eliminar
              </Button>
            )}
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={saving || categories.length === 0}>{saving ? "Guardando…" : "Guardar"}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
