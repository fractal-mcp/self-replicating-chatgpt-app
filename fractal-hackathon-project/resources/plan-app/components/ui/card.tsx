import type { HTMLAttributes } from "react";
import { cn } from "../../lib/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("fr-shell", className)} {...props} />;
}

export function CardInner({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("fr-shell__inner", className)} {...props} />;
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("fr-card-header", className)} {...props} />;
}
