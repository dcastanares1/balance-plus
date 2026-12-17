import type { WishListPriority } from "./types";

export const DEFAULT_PLACES = ["Caja Seguridad", "Efectivo", "Deel"] as const;

/** Cantidad fija de transacciones mostradas en el dashboard */
export const DASHBOARD_TX_LIMIT = 8;

export const SALARY_PAGE_SIZE = 10;

/** Horas por mes de referencia para 2026 */
export const MONTHLY_HOURS_2026: Record<number, number> = {
  1: 176, 2: 160, 3: 176, 4: 176, 5: 168, 6: 176,
  7: 184, 8: 168, 9: 176, 10: 176, 11: 168, 12: 184,
};

export const MONTH_NAMES_ES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

export const MONTH_NAMES_ES_SHORT = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

export const WISH_PRIORITY_WEIGHT: Record<WishListPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export const WISH_PRIORITY_LABELS: Record<WishListPriority, string> = {
  low: "Baja",
  medium: "Media",
  high: "Alta",
};

export const HOURLY_RATE_STORAGE_KEY = "balance-plus-hourly-rate";

export const DEFAULT_HOURLY_RATE = 33.5;

export const FAMILY_DASHBOARD_FUTURE_MONTHS = 4;
