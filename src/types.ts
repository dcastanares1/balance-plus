export type ViewId = "dashboard" | "upcoming" | "familyFinancing" | "incomeProjections" | "wishList" | "fixedExpenses" | "investments";

export type WishListStatus = "pending" | "purchased";

export type WishListPriority = "low" | "medium" | "high";

export interface WishListItem {
  id: string;
  name: string;
  estimatedPrice: number | null;
  notes: string | null;
  priority: WishListPriority;
  status: WishListStatus;
  createdAt: string;
  purchasedAt: string | null;
}

export type ProjectionLineType = "income" | "expense";

export interface SalaryEntry {
  id: string;
  year: number;
  month: number;
  hours: number;
  hourlyRate: number;
}

export interface Entry {
  id: number;
  date: string;
  place: string;
  amount: number;
  comment: string;
}

export type TxType = "income" | "expense" | "transfer";

export interface FormState {
  date: string;
  place: string;
  amount: string;
  comment: string;
}

export type FamilyFinancingStatus = "in_progress" | "completed";

export interface IncomeProjectionMonth {
  id: string;
  year: number;
  month: number;
}

export interface IncomeProjectionLine {
  id: string;
  monthId: string;
  description: string;
  amount: number;
  sortOrder: number;
}

export interface FamilyFinancingItem {
  id: string;
  name: string;
  totalAmount: number;
  purchaseDate: string;
  notes: string | null;
  installmentCount: number;
  status: FamilyFinancingStatus;
  createdAt: string;
  completedAt: string | null;
}

export interface FamilyFinancingInstallment {
  id: string;
  itemId: string;
  installmentNumber: number;
  amount: number;
  dueDate: string;
  isPaid: boolean;
  paidAt: string | null;
  createdAt: string;
}

export type FamilyMonthSummaryStatus = "paid" | "pending" | "partial" | "empty";

export interface FamilyMonthSummary {
  year: number;
  month: number;
  total: number;
  paidCount: number;
  count: number;
  status: FamilyMonthSummaryStatus;
  isCurrentMonth: boolean;
}

/* ---- Gastos Fijos ---- */
export interface FixedExpenseCategory {
  id: number;
  name: string;
  sortOrder: number;
}

export interface FixedExpense {
  id: number;
  categoryId: number;
  name: string;
  note: string | null;
  isActive: boolean;
  sortOrder: number;
}

/** Monto cargado de un gasto fijo en un mes puntual. */
export interface FixedExpenseAmount {
  expenseId: number;
  year: number;
  month: number;
  amount: number;
}

/* ---- Inversiones ---- */
export type InvestmentTransactionType = "deposit" | "withdrawal";

export interface InvestmentTransaction {
  id: number;
  /** Fecha en formato YYYY-MM-DD. */
  date: string;
  type: InvestmentTransactionType;
  /** Monto en pesos, siempre positivo: el tipo indica si entra o sale. */
  amountArs: number;
  /** Dólar MEP de cierre del día del movimiento. */
  mepRate: number;
  note: string | null;
}

/** Valor de la cartera en dólares, cargado a mano en una fecha. */
export interface InvestmentValuation {
  id: number;
  valuedOn: string;
  valueUsd: number;
  note: string | null;
}
