/* Lectura y formato de montos escritos a mano (compartido por Gastos Fijos e Inversiones). */

export type ParsedAmount = { kind: "empty" } | { kind: "ok"; value: number } | { kind: "invalid" };

/**
 * Interpreta lo que se escribe en un campo de monto.
 * Acepta "1234,56", "1.234,56", "1,234.56", "12.5", "$ 1 500". Con un solo separador y exactamente
 * 3 dígitos después (ej. "1.234"), lo toma como separador de miles. No acepta negativos.
 */
export function parseAmountInput(raw: string): ParsedAmount {
  const text = raw.replace(/[\s$]/g, "");
  if (text === "") return { kind: "empty" };
  if (!/^[0-9.,]+$/.test(text)) return { kind: "invalid" };
  const lastDot = text.lastIndexOf(".");
  const lastComma = text.lastIndexOf(",");
  let normalized: string;
  if (lastDot !== -1 && lastComma !== -1) {
    const decimalSep = lastDot > lastComma ? "." : ",";
    const thousandsSep = decimalSep === "." ? "," : ".";
    normalized = text.split(thousandsSep).join("").replace(decimalSep, ".");
  } else if (lastDot !== -1 || lastComma !== -1) {
    const sep = lastDot !== -1 ? "." : ",";
    const parts = text.split(sep);
    const looksLikeThousands = parts.length > 2 || (parts[1].length === 3 && parts[0].length >= 1 && parts[0].length <= 3);
    if (parts.length > 2) {
      if (!parts.slice(1).every((p) => p.length === 3) || parts[0].length > 3 || parts[0].length === 0) return { kind: "invalid" };
      normalized = parts.join("");
    } else if (looksLikeThousands) {
      normalized = parts.join("");
    } else {
      normalized = `${parts[0]}.${parts[1]}`;
    }
  } else {
    normalized = text;
  }
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return { kind: "invalid" };
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return { kind: "invalid" };
  return { kind: "ok", value };
}

/** Texto para mostrar un monto dentro de un campo editable (coma decimal, sin separador de miles). */
export function formatAmountForInput(value: number): string {
  return value.toLocaleString("es-AR", { useGrouping: false, minimumFractionDigits: 0, maximumFractionDigits: 2 });
}
