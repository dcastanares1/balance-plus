import type { HTMLAttributes } from "react";
import { cx } from "./cx";

type DivProps = HTMLAttributes<HTMLDivElement>;

export function Card({ className, ...props }: DivProps) {
  return <div className={cx("ui-card", className)} {...props} />;
}
export function CardHeader({ className, ...props }: DivProps) {
  return <div className={cx("ui-card-header", className)} {...props} />;
}
export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cx("ui-card-title", className)} {...props} />;
}
export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cx("ui-card-description", className)} {...props} />;
}
export function CardContent({ className, ...props }: DivProps) {
  return <div className={cx("ui-card-content", className)} {...props} />;
}
