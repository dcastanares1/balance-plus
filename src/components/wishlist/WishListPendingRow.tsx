import type { WishListItem } from "../../types";
import { WISH_PRIORITY_LABELS } from "../../constants";
import { formatCurrency } from "../../lib/format";
import { Badge, Button, CheckIcon, PencilIcon, Trash2Icon } from "../ui";

interface WishListPendingRowProps {
  item: WishListItem;
  onMarkPurchased: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const PRIORITY_TONE = { high: "danger", medium: "warning", low: "neutral" } as const;

/** Fila de un deseo pendiente: nombre, prioridad, precio y acciones. */
export function WishListPendingRow({ item, onMarkPurchased, onEdit, onDelete }: WishListPendingRowProps) {
  return (
    <div className="ui-row">
      <div className="ui-row-body">
        <span className="ui-row-title">{item.name}</span>
        <span className="ui-row-meta">
          <Badge tone={PRIORITY_TONE[item.priority]}>{WISH_PRIORITY_LABELS[item.priority]}</Badge>
          {item.notes && <span className="ui-row-note">{item.notes}</span>}
        </span>
      </div>
      {item.estimatedPrice != null && <span className="ui-row-amount">{formatCurrency(item.estimatedPrice)}</span>}
      <Button variant="outline" size="sm" onClick={onMarkPurchased} aria-label={`Marcar ${item.name} como comprado`}>
        <CheckIcon /> Comprado
      </Button>
      <Button variant="ghost" size="icon" onClick={onEdit} aria-label="Editar deseo" title="Editar">
        <PencilIcon />
      </Button>
      <Button variant="ghost" size="icon" onClick={onDelete} aria-label="Eliminar deseo" title="Eliminar">
        <Trash2Icon />
      </Button>
    </div>
  );
}
