import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
    variant?: "neutral" | "success" | "warning" | "danger" | "brand";
    /** Custom category color: renders the standard 10%-tint pill in that color. */
    color?: string;
    icon?: React.ReactNode;
}

const variants = {
    neutral: "bg-surface-inset text-ink-secondary",
    success: "bg-success-50 text-success-700",
    warning: "bg-warning-50 text-warning-700",
    danger: "bg-danger-50 text-danger-700",
    brand: "bg-brand-50 text-brand-600",
};

export function Badge({ variant = "neutral", color, icon, className, style, children, ...props }: BadgeProps) {
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold",
                !color && variants[variant],
                className
            )}
            style={color ? { backgroundColor: `${color}1A`, color, ...style } : style}
            {...props}
        >
            {icon}
            {children}
        </span>
    );
}
