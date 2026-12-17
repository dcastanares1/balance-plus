interface ProgressProps {
  value: number;
  label?: string;
}

/** Barra de progreso (0 a 100). Usa spans para poder vivir dentro de un botón. */
export function Progress({ value, label }: ProgressProps) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <span className="ui-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label={label}>
      <span className="ui-progress-bar" style={{ width: `${pct}%` }} />
    </span>
  );
}
