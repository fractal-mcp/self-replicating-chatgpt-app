import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

type ButtonVariant = "branding" | "secondary" | "outline" | "sort" | "danger";
type ButtonSize = "sm" | "default" | "md" | "lg" | "xl";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export function Button({
  className,
  variant = "branding",
  size = "default",
  fullWidth = false,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "fr-btn",
        `fr-btn--${variant}`,
        `fr-btn--${size}`,
        fullWidth && "fr-btn--full",
        className,
      )}
      {...props}
    />
  );
}
