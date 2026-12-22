import type { ButtonHTMLAttributes } from "react";
import { cx } from "./cx";

export type ButtonVariant = "default" | "secondary" | "outline" | "ghost" | "destructive";
export type ButtonSize = "default" | "sm" | "icon";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

/** Botón del tema (variantes y tamaños como shadcn/ui). */
export function Button({ variant = "default", size = "default", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={cx("ui-btn", `ui-btn--${variant}`, `ui-btn--${size}`, className)} {...props} />;
}
