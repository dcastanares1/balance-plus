import type { ReactNode } from "react";
import { ChevronRightIcon } from "./icons";

interface ListRowProps {
  title: ReactNode;
  meta?: ReactNode;
  right?: ReactNode;
  children?: ReactNode;
  onClick?: () => void;
}

/** Fila clickeable de una lista (título, detalle, valor a la derecha y flecha). */
export function ListRow({ title, meta, right, children, onClick }: ListRowProps) {
  return (
    <button type="button" className="ui-list-row" onClick={onClick}>
      <span className="ui-list-row-body">
        <span className="ui-list-row-title">{title}</span>
        {meta != null && <span className="ui-list-row-meta">{meta}</span>}
        {children}
      </span>
      {right != null && <span className="ui-list-row-right">{right}</span>}
      <ChevronRightIcon className="ui-list-row-chevron" />
    </button>
  );
}
