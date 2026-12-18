import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import type { FixedExpense, FixedExpenseCategory } from "../../types";
import { Button, CheckIcon, PencilIcon, Trash2Icon } from "../ui";
import { useEscapeKey } from "./useEscapeKey";
import type { OpResult } from "./useFixedExpenses";

interface CategoriesModalProps {
  categories: FixedExpenseCategory[];
  expenses: FixedExpense[];
  onAdd: (name: string) => Promise<OpResult>;
  onRename: (id: number, name: string) => Promise<OpResult>;
  onDelete: (id: number) => Promise<OpResult>;
  onClose: () => void;
}

/** Administra las categorías: agregar, renombrar y borrar (solo si no tienen gastos). */
export function CategoriesModal({ categories, expenses, onAdd, onRename, onDelete, onClose }: CategoriesModalProps) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [error, setError] = useState<string | null>(null);
  useEscapeKey(onClose);

  const nameTaken = (name: string, exceptId?: number) =>
    categories.some((c) => c.id !== exceptId && c.name.trim().toLowerCase() === name.trim().toLowerCase());

  const handleAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return;
    if (nameTaken(name)) {
      setError("Ya existe una categoría con ese nombre.");
      return;
    }
    const result = await onAdd(name);
    if (result.ok) {
      setNewName("");
      setError(null);
    } else setError(result.error);
  };

  const handleRename = async (id: number) => {
    const name = editName.trim();
    if (!name) return;
    if (nameTaken(name, id)) {
      setError("Ya existe una categoría con ese nombre.");
      return;
    }
    const result = await onRename(id, name);
    if (result.ok) {
      setEditingId(null);
      setError(null);
    } else setError(result.error);
  };

  const handleDelete = async (id: number) => {
    const result = await onDelete(id);
    setError(result.ok ? null : result.error);
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="fx-cats-title" onClick={onClose}>
      <div className="modal modal-fx modal-fx-wide" onClick={(event) => event.stopPropagation()}>
        <h2 id="fx-cats-title" className="modal-title">Categorías</h2>
        <form className="fx-cat-add" onSubmit={handleAdd}>
          <input className="input" value={newName} placeholder="Nueva categoría" aria-label="Nueva categoría" onChange={(e: ChangeEvent<HTMLInputElement>) => setNewName(e.target.value)} />
          <Button type="submit" disabled={newName.trim() === ""}>Agregar</Button>
        </form>
        <ul className="fx-cat-list">
          {categories.map((category) => {
            const count = expenses.filter((e) => e.categoryId === category.id).length;
            const editing = editingId === category.id;
            return (
              <li key={category.id} className="fx-cat-item">
                {editing ? (
                  <input
                    className="input"
                    value={editName}
                    autoFocus
                    aria-label={`Nuevo nombre para ${category.name}`}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setEditName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleRename(category.id);
                      if (e.key === "Escape") setEditingId(null);
                    }}
                  />
                ) : (
                  <span className="fx-cat-name">
                    {category.name}
                    <span className="fx-cat-count">{count} {count === 1 ? "gasto" : "gastos"}</span>
                  </span>
                )}
                {editing ? (
                  <Button variant="ghost" size="icon" onClick={() => void handleRename(category.id)} aria-label="Guardar nombre" title="Guardar">
                    <CheckIcon />
                  </Button>
                ) : (
                  <Button variant="ghost" size="icon" onClick={() => { setEditingId(category.id); setEditName(category.name); setError(null); }} aria-label={`Renombrar ${category.name}`} title="Renombrar">
                    <PencilIcon />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="ui-btn--danger-hover"
                  disabled={count > 0}
                  onClick={() => void handleDelete(category.id)}
                  aria-label={`Eliminar ${category.name}`}
                  title={count > 0 ? "Primero movés o eliminás sus gastos" : "Eliminar"}
                >
                  <Trash2Icon />
                </Button>
              </li>
            );
          })}
          {categories.length === 0 && <li className="ui-muted">Todavía no hay categorías.</li>}
        </ul>
        {error && <p className="error-text" role="alert">{error}</p>}
        <div className="modal-actions">
          <Button variant="outline" onClick={onClose}>Cerrar</Button>
        </div>
      </div>
    </div>
  );
}
