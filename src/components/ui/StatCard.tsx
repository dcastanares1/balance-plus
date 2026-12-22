import type { ReactNode } from "react";
import { Card } from "./Card";
import { cx } from "./cx";

interface StatCardProps {
  label: string;
  value: ReactNode;
  caption?: ReactNode;
  action?: ReactNode;
  className?: string;
  /** Clase extra para el número grande (por ejemplo, para colorearlo). */
  valueClassName?: string;
}

/** Tarjeta de métrica: etiqueta, número grande y una línea de contexto. */
export function StatCard({ label, value, caption, action, className, valueClassName }: StatCardProps) {
  return (
    <Card className={cx("ui-stat", className)}>
      <div className="ui-stat-head">
        <p className="ui-stat-label">{label}</p>
        {action}
      </div>
      <p className={cx("ui-stat-value", valueClassName)}>{value}</p>
      {caption != null && <p className="ui-stat-caption">{caption}</p>}
    </Card>
  );
}
