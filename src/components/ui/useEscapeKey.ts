import { useEffect } from "react";

/** Cierra un diálogo al apretar Escape. */
export function useEscapeKey(onEscape: () => void) {
  useEffect(() => {
    const handler = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onEscape();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onEscape]);
}
