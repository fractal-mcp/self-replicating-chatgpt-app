import { cn } from "../../lib/cn";

export type StatusType =
  | "success"
  | "pending"
  | "processing"
  | "warning"
  | "error"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface StatusBadgeProps {
  data?: {
    status?: StatusType;
  };
  appearance?: {
    label?: string;
    showIcon?: boolean;
    size?: "sm" | "md" | "lg";
  };
}

const statusConfig: Record<StatusType, { icon: string; className: string; defaultLabel: string }> = {
  success: { icon: "✓", className: "fr-msb--success", defaultLabel: "Success" },
  pending: { icon: "○", className: "fr-msb--pending", defaultLabel: "Pending" },
  processing: { icon: "⟳", className: "fr-msb--processing", defaultLabel: "Processing" },
  warning: { icon: "!", className: "fr-msb--warning", defaultLabel: "Warning" },
  error: { icon: "×", className: "fr-msb--error", defaultLabel: "Error" },
  shipped: { icon: "↗", className: "fr-msb--shipped", defaultLabel: "Shipped" },
  delivered: { icon: "✓", className: "fr-msb--delivered", defaultLabel: "Delivered" },
  cancelled: { icon: "×", className: "fr-msb--cancelled", defaultLabel: "Cancelled" },
};

const sizeClasses = {
  sm: "fr-msb--sm",
  md: "fr-msb--md",
  lg: "fr-msb--lg",
};

const iconSizes = {
  sm: "fr-msb__icon--sm",
  md: "fr-msb__icon--md",
  lg: "fr-msb__icon--lg",
};

export function StatusBadge({ data, appearance }: StatusBadgeProps) {
  const status = data?.status ?? "pending";
  const config = statusConfig[status];
  const size = appearance?.size ?? "md";
  const showIcon = appearance?.showIcon ?? true;
  const label = appearance?.label ?? config.defaultLabel;

  return (
    <span className={cn("fr-msb", config.className, sizeClasses[size])}>
      {showIcon && (
        <span className={cn("fr-msb__icon", iconSizes[size], status === "processing" && "fr-msb__icon--spin")}>{config.icon}</span>
      )}
      {label}
    </span>
  );
}
