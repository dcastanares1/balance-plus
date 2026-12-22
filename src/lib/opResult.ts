/** Resultado de una operación contra Supabase: ok, o un mensaje de error para mostrar. */
export type OpResult = { ok: true } | { ok: false; error: string };

export const OK: OpResult = { ok: true };

export const errorMessage = (error: { message?: string } | null | undefined): string => error?.message ?? "Error desconocido";

export const failed = (error: { message?: string } | null | undefined): OpResult => ({ ok: false, error: errorMessage(error) });
