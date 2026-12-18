import { MONTH_NAMES_ES } from "../../constants";
import { formatCurrency } from "../../lib/format";
import { buildYearProjection, type ProjectionMonthRow } from "../../lib/projections";
import { Badge, Button, Card, ChevronLeftIcon, ChevronRightIcon, PageHeader, PencilIcon, PlusIcon, StatCard } from "../ui";

const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

interface IncomeProjectionsScreenProps {
  rows: ProjectionMonthRow[];
  startingBalance: number;
  year: number;
  onYearChange: (year: number) => void;
  onEditStartingBalance: () => void;
  /** Abre el diálogo para agregar un mes (con el año seleccionado). */
  onAddMonth: (year: number) => void;
  /** Agrega un mes puntual de la grilla y abre su detalle. */
  onAddSpecificMonth: (year: number, month: number) => void;
  onOpenMonth: (row: ProjectionMonthRow) => void;
}

const deltaTone = (delta: number) => (delta > 0 ? "success" : delta < 0 ? "danger" : "neutral");
const signed = (value: number) => `${value > 0 ? "+" : ""}${formatCurrency(value)}`;

/** Proyección de ingresos por año: 12 meses con saldo corrido; el cierre de un año es la apertura del siguiente. */
export function IncomeProjectionsScreen({
  rows,
  startingBalance,
  year,
  onYearChange,
  onEditStartingBalance,
  onAddMonth,
  onAddSpecificMonth,
  onOpenMonth,
}: IncomeProjectionsScreenProps) {
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth() + 1;
  const projection = buildYearProjection(rows, startingBalance, year);
  const goTo = (target: number) => onYearChange(Math.min(MAX_YEAR, Math.max(MIN_YEAR, target)));

  return (
    <section className="page-section">
      <PageHeader
        title="Proyección de Ingresos"
        description="Planificá ingresos y gastos mes a mes. El saldo final de cada año pasa como saldo inicial del siguiente."
        actions={
          <Button onClick={() => onAddMonth(year)}>
            <PlusIcon /> Agregar mes
          </Button>
        }
      />

      <div className="ui-period-bar">
        <div className="ui-period-nav">
          <Button variant="outline" size="icon" onClick={() => goTo(year - 1)} disabled={year <= MIN_YEAR} aria-label={`Ir a ${year - 1}`} title="Año anterior">
            <ChevronLeftIcon />
          </Button>
          <span className="ui-period-label" aria-live="polite">{year}</span>
          <Button variant="outline" size="icon" onClick={() => goTo(year + 1)} disabled={year >= MAX_YEAR} aria-label={`Ir a ${year + 1}`} title="Año siguiente">
            <ChevronRightIcon />
          </Button>
        </div>
        {year !== currentYear && (
          <Button variant="ghost" size="sm" onClick={() => goTo(currentYear)}>
            Volver a {currentYear}
          </Button>
        )}
      </div>

      <div className="ui-stat-grid">
        <StatCard
          label={`Saldo inicial ${year}`}
          value={formatCurrency(projection.openingBalance)}
          caption={
            projection.openingFromStartingBalance ? (
              <span className="proj-inline-action">
                Saldo inicial de la proyección
                <Button variant="outline" size="sm" onClick={onEditStartingBalance}>
                  <PencilIcon /> Editar
                </Button>
              </span>
            ) : (
              `Viene del saldo final de ${year - 1}`
            )
          }
        />
        <StatCard label={`Ingresos ${year}`} value={formatCurrency(projection.income)} caption="Suma de líneas positivas" />
        <StatCard label={`Gastos ${year}`} value={formatCurrency(projection.expenses)} caption="Suma de líneas negativas" />
        <StatCard
          label={`Saldo final ${year}`}
          value={formatCurrency(projection.endingBalance)}
          caption={
            <>
              <Badge tone={deltaTone(projection.net)}>{signed(projection.net)}</Badge> en el año
            </>
          }
        />
      </div>

      <Card className="ui-list-card">
        <ul className="ui-list">
          {projection.months.map((entry) => {
            const isCurrent = year === currentYear && entry.month === currentMonth;
            const name = MONTH_NAMES_ES[entry.month - 1];
            const title = (
              <span className="proj-month-title">
                {name}
                {isCurrent && <Badge tone="info">Actual</Badge>}
              </span>
            );
            if (entry.row) {
              const row = entry.row;
              return (
                <li key={entry.month}>
                  <button type="button" className="ui-list-row" onClick={() => onOpenMonth(row)}>
                    <span className="ui-list-row-body">
                      <span className="ui-list-row-title">{title}</span>
                      <span className="ui-list-row-meta">{`${row.lines.length} línea${row.lines.length !== 1 ? "s" : ""}`}</span>
                    </span>
                    <span className="ui-list-row-right">
                      <span className="ui-list-row-amount">{formatCurrency(entry.endingBalance)}</span>
                      <Badge tone={deltaTone(entry.delta)}>{signed(entry.delta)}</Badge>
                    </span>
                    <ChevronRightIcon className="ui-list-row-chevron" />
                  </button>
                </li>
              );
            }
            return (
              <li key={entry.month}>
                <div className="ui-list-row ui-list-row--empty">
                  <span className="ui-list-row-body">
                    <span className="ui-list-row-title">{title}</span>
                    <span className="ui-list-row-meta">Sin proyección · el saldo se mantiene</span>
                  </span>
                  <span className="ui-list-row-right">
                    <span className="ui-list-row-amount ui-list-row-amount--muted">{formatCurrency(entry.endingBalance)}</span>
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => onAddSpecificMonth(year, entry.month)} aria-label={`Agregar ${name} ${year}`}>
                    <PlusIcon /> Agregar
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="proj-carry">
          <span>
            Saldo final {year}: <strong>{formatCurrency(projection.endingBalance)}</strong>. Pasa como saldo inicial de {year + 1}.
          </span>
          <Button variant="outline" size="sm" onClick={() => goTo(year + 1)} disabled={year >= MAX_YEAR}>
            Ver {year + 1} <ChevronRightIcon />
          </Button>
        </div>
      </Card>
    </section>
  );
}
