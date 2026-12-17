import type { ReactNode } from "react";
import { Card } from "./Card";
import { cx } from "./cx";

interface StatCardProps {
  label: string;
  value: ReactNode;
  caption?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** Tarjeta de métrica: etiqueta, número grande y una línea de contexto. */
export function StatCard({ label, value, caption, action, className }: StatCardProps) {
  return (
    <Card className={cx("ui-stat", className)}>
      <div className="ui-stat-head">
        <p className="ui-stat-label">{label}</p>
        {action}
      </div>
      <p className="ui-stat-value">{value}</p>
      {caption != null && <p className="ui-stat-caption">{caption}</p>}
    </Card>
  );
}
