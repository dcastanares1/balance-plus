import { useEffect, useMemo, useState } from "react";
import type { FixedExpense } from "../../types";
import { MONTH_NAMES_ES } from "../../constants";
import { formatCurrency } from "../../lib/format";
import {
  averageRecentMonths,
  buildMonthView,
  monthHasData,
  monthTotal,
  planCopyFromPrevious,
  projectNextMonthTotal,
  shiftMonth,
  type YearMonth,
} from "../../lib/fixedExpenses";
import { Badge, Button, Card, ChevronLeftIcon, ChevronRightIcon, EmptyState, PageHeader, PlusIcon, Progress, StatCard } from "../ui";
import { CategoriesModal } from "./CategoriesModal";
import { ConfirmModal } from "./ConfirmModal";
import { ExpenseFormModal } from "./ExpenseFormModal";
import { ExpenseRow } from "./ExpenseRow";
import { useFixedExpenses } from "./useFixedExpenses";

type ExpenseModal = { kind: "add"; categoryId?: number } | { kind: "edit"; expense: FixedExpense } | null;

const monthLabel = (ym: YearMonth) => `${MONTH_NAMES_ES[ym.month - 1]} ${ym.year}`;

/** Sección "Gastos Fijos": montos mensuales por gasto, totales y proyección. No modifica saldos. */
export function FixedExpensesScreen() {
  const fx = useFixedExpenses();
  const today = new Date();
  const [ym, setYm] = useState<YearMonth>({ year: today.getFullYear(), month: today.getMonth() + 1 });
  const [expenseModal, setExpenseModal] = useState<ExpenseModal>(null);
  const [showCategories, setShowCategories] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<FixedExpense | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  useEffect(() => {
    setNotice(null);
  }, [ym.year, ym.month]);

  const view = useMemo(() => buildMonthView(fx.categories, fx.expenses, fx.amounts, ym), [fx.categories, fx.expenses, fx.amounts, ym]);
  const prevYm = shiftMonth(ym, -1);
  const nextYm = shiftMonth(ym, 1);
  const total = monthTotal(fx.amounts, ym);
  const prevTotal = monthTotal(fx.amounts, prevYm);
  const prevHasData = monthHasData(fx.amounts, prevYm);
  const projected = projectNextMonthTotal(fx.expenses, fx.amounts, ym);
  const average = averageRecentMonths(fx.amounts, ym, 3);
  const copyPlan = planCopyFromPrevious(fx.expenses, fx.amounts, ym);
  const delta = total - prevTotal;
  const filledPct = view.rowCount === 0 ? 0 : (view.filledCount / view.rowCount) * 100;

  const handleCopy = async () => {
    const result = await fx.copyFromPreviousMonth(ym);
    if (!result.ok) setNotice({ tone: "danger", text: `No se pudo copiar: ${result.error}` });
    else setNotice({ tone: "success", text: `Se copiaron ${result.count ?? 0} montos de ${monthLabel(prevYm)}. Revisalos y ajustá lo que haga falta.` });
  };

  const hasAnyExpense = fx.expenses.length > 0;

  return (
    <section className="page-section">
      <PageHeader
        title="Gastos Fijos"
        description="Tus gastos mensuales recurrentes. Esta sección no modifica tus saldos."
        actions={
          <>
            <Button variant="outline" onClick={() => setShowCategories(true)}>Categorías</Button>
            <Button onClick={() => setExpenseModal({ kind: "add" })} disabled={fx.categories.length === 0}>
              <PlusIcon /> Nuevo gasto
            </Button>
          </>
        }
      />

      {fx.loadError && (
        <Card className="ui-banner ui-banner--danger">
          <p>
            No se pudieron cargar los gastos fijos: {fx.loadError}. ¿Ya corriste el archivo <strong>supabase-fixed-expenses.sql</strong> en Supabase?
          </p>
          <Button variant="outline" size="sm" onClick={() => void fx.reload()}>Reintentar</Button>
        </Card>
      )}

      {fx.loading && !fx.loadError && <p className="ui-muted">Cargando…</p>}

      {!fx.loading && !fx.loadError && (
        <>
          <div className="fx-monthbar">
            <div className="fx-monthnav">
              <Button variant="outline" size="icon" onClick={() => setYm(prevYm)} aria-label={`Ir a ${monthLabel(prevYm)}`} title="Mes anterior">
                <ChevronLeftIcon />
              </Button>
              <span className="fx-month-label" aria-live="polite">{monthLabel(ym)}</span>
              <Button variant="outline" size="icon" onClick={() => setYm(nextYm)} aria-label={`Ir a ${monthLabel(nextYm)}`} title="Mes siguiente">
                <ChevronRightIcon />
              </Button>
            </div>
            <Button variant="outline" disabled={copyPlan.length === 0} onClick={() => void handleCopy()} title={copyPlan.length === 0 ? "No hay montos vacíos para completar con los del mes anterior" : undefined}>
              Copiar del mes anterior{copyPlan.length > 0 ? ` (${copyPlan.length})` : ""}
            </Button>
          </div>

          {notice && (
            <Card className={`ui-banner ui-banner--${notice.tone}`}>
              <p>{notice.text}</p>
              <Button variant="ghost" size="sm" onClick={() => setNotice(null)}>Cerrar</Button>
            </Card>
          )}

          <div className="ui-stat-grid">
            <StatCard
              label={`Total de ${MONTH_NAMES_ES[ym.month - 1]}`}
              value={formatCurrency(total)}
              caption={
                prevHasData && view.filledCount > 0 ? (
                  <>
                    <Badge tone={delta > 0 ? "danger" : delta < 0 ? "success" : "neutral"}>
                      {delta > 0 ? "+" : ""}
                      {formatCurrency(delta)}
                    </Badge>{" "}
                    vs {MONTH_NAMES_ES[prevYm.month - 1]}
                  </>
                ) : prevHasData ? (
                  "Todavía no cargaste montos este mes"
                ) : (
                  "Sin datos del mes anterior"
                )
              }
            />
            <StatCard
              label="Montos cargados"
              value={`${view.filledCount} de ${view.rowCount}`}
              caption={<Progress value={filledPct} label={`${view.filledCount} de ${view.rowCount} gastos con monto`} />}
            />
            <StatCard
              label={`Proyección ${MONTH_NAMES_ES[nextYm.month - 1]}`}
              value={projected > 0 ? formatCurrency(projected) : "—"}
              caption={projected > 0 ? `Repitiendo los montos de ${MONTH_NAMES_ES[ym.month - 1]}` : "Cargá montos para proyectar"}
            />
            <StatCard
              label="Promedio 3 meses"
              value={average ? formatCurrency(average.average) : "—"}
              caption={average ? `De ${average.months} ${average.months === 1 ? "mes" : "meses"} con datos` : "Todavía no hay datos"}
            />
          </div>

          {fx.categories.length === 0 ? (
            <EmptyState
              title="Todavía no hay categorías"
              description="Creá una categoría (por ejemplo, una propiedad o un grupo de gastos) y después agregá sus gastos."
              action={<Button onClick={() => setShowCategories(true)}>Crear categoría</Button>}
            />
          ) : (
            view.groups.map((group) => (
              <Card key={group.category.id} className="fx-category">
                <div className="fx-category-head">
                  <h3 className="fx-category-name">{group.category.name}</h3>
                  <span className="fx-category-subtotal">{formatCurrency(group.subtotal)}</span>
                </div>
                {group.rows.length === 0 ? (
                  <div className="fx-category-empty">
                    <span>Sin gastos en esta categoría.</span>
                    <Button variant="ghost" size="sm" onClick={() => setExpenseModal({ kind: "add", categoryId: group.category.id })}>
                      <PlusIcon /> Agregar gasto
                    </Button>
                  </div>
                ) : (
                  group.rows.map((row) => (
                    <ExpenseRow
                      key={`${row.expense.id}-${ym.year}-${ym.month}`}
                      expense={row.expense}
                      amount={row.amount}
                      onSave={(expenseId, amount) => fx.setAmount(expenseId, ym, amount)}
                      onEdit={(expense) => setExpenseModal({ kind: "edit", expense })}
                    />
                  ))
                )}
              </Card>
            ))
          )}

          {fx.categories.length > 0 && !hasAnyExpense && <p className="ui-muted">Todavía no hay gastos. Usá “Nuevo gasto” para agregar el primero.</p>}
        </>
      )}

      {expenseModal && (
        <ExpenseFormModal
          expense={expenseModal.kind === "edit" ? expenseModal.expense : undefined}
          defaultCategoryId={expenseModal.kind === "add" ? expenseModal.categoryId : undefined}
          categories={fx.categories}
          allExpenses={fx.expenses}
          onSubmit={(values) => (expenseModal.kind === "edit" ? fx.updateExpense(expenseModal.expense.id, values) : fx.addExpense(values))}
          onDelete={(expense) => {
            setExpenseModal(null);
            setExpenseToDelete(expense);
          }}
          onClose={() => setExpenseModal(null)}
        />
      )}

      {showCategories && (
        <CategoriesModal
          categories={fx.categories}
          expenses={fx.expenses}
          onAdd={fx.addCategory}
          onRename={fx.renameCategory}
          onDelete={fx.deleteCategory}
          onClose={() => setShowCategories(false)}
        />
      )}

      {expenseToDelete && (
        <ConfirmModal
          title="Eliminar gasto"
          confirmLabel="Eliminar"
          onConfirm={() => fx.deleteExpense(expenseToDelete.id)}
          onClose={() => setExpenseToDelete(null)}
        >
          <p>
            ¿Eliminar <strong>{expenseToDelete.name}</strong>? Se borrarán también los montos de{" "}
            {fx.amounts.filter((a) => a.expenseId === expenseToDelete.id).length} meses cargados. No se puede deshacer.
          </p>
          <p>Si solo querés dejar de usarlo, cancelá y desmarcá “Activo” al editarlo: así conserva su historial.</p>
        </ConfirmModal>
      )}
    </section>
  );
}
