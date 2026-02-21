import type { ElementType, HTMLAttributes } from "react";
import { cn } from "../../lib/cn";

type TextSize = "p1" | "p2" | "p3" | "p4" | "p5";
type TextWeight = "normal" | "medium" | "semibold" | "bold";
type TextTone =
  | "default"
  | "muted"
  | "primary"
  | "destructive"
  | "foreground"
  | "neutral-700"
  | "neutral-600"
  | "neutral-400";

export interface TextProps extends Omit<HTMLAttributes<HTMLElement>, "color"> {
  as?: ElementType;
  size?: TextSize;
  weight?: TextWeight;
  tone?: TextTone;
}

export function Text({
  as: Component = "p",
  className,
  size = "p1",
  weight = "normal",
  tone = "muted",
  ...props
}: TextProps) {
  return (
    <Component
      className={cn("fr-text", `fr-text--${size}`, `fr-text--${weight}`, `fr-text--${tone}`, className)}
      {...props}
    />
  );
}

export interface CodeProps extends Omit<HTMLAttributes<HTMLElement>, "color"> {
  as?: ElementType;
  size?: TextSize;
  weight?: TextWeight;
  tone?: TextTone;
}

export function Code({
  as: Component = "code",
  className,
  size = "p2",
  weight = "medium",
  tone = "foreground",
  ...props
}: CodeProps) {
  return (
    <Component
      className={cn("fr-code", `fr-code--${size}`, `fr-code--${weight}`, `fr-code--${tone}`, className)}
      {...props}
    />
  );
}
