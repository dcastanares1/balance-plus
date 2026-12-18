import type { Entry } from "../types";

export function isTransferEntry(entry: Entry): boolean {
  return /^Transferencia (a|desde) /i.test(entry.comment);
}
