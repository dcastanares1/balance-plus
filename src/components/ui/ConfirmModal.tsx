import { useState } from "react";
import type { ReactNode } from "react";
import type { OpResult } from "../../lib/opResult";
import { Button } from "./Button";
import { useEscapeKey } from "./useEscapeKey";

interface ConfirmModalProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => Promise<OpResult>;
  onClose: () => void;
}

/** Confirmación de una acción destructiva. */
export function ConfirmModal({ title, children, confirmLabel, onConfirm, onClose }: ConfirmModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEscapeKey(onClose);

  const handleConfirm = async () => {
    setBusy(true);
    setError(null);
    const result = await onConfirm();
    setBusy(false);
    if (result.ok) onClose();
    else setError(result.error);
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="fx-confirm-title" onClick={onClose}>
      <div className="modal modal-fx" onClick={(event) => event.stopPropagation()}>
        <h2 id="fx-confirm-title" className="modal-title">{title}</h2>
        <div className="modal-body">{children}</div>
        {error && <p className="error-text" role="alert">{error}</p>}
        <div className="modal-actions">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button variant="destructive" disabled={busy} onClick={() => void handleConfirm()}>{busy ? "Eliminando…" : confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}
