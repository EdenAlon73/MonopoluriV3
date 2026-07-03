import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: "primary" | "secondary" | "ghost" | "danger" | "danger-soft";
    size?: "sm" | "md" | "lg" | "icon" | "icon-sm";
    loading?: boolean;
}

const variants = {
    primary: "bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700",
    secondary: "bg-white border border-border text-ink hover:bg-surface-subtle",
    ghost: "bg-transparent text-ink-secondary hover:bg-surface-inset hover:text-ink",
    danger: "bg-danger-500 text-white hover:bg-danger-600 active:bg-danger-700",
    "danger-soft": "bg-danger-50 text-danger-600 hover:bg-danger-100",
};

const sizes = {
    sm: "h-9 px-3 text-xs",
    md: "h-11 px-4 text-sm", // 44px default tap target
    lg: "h-12 px-6 text-base",
    icon: "h-11 w-11 p-0",
    "icon-sm": "h-9 w-9 p-0",
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant = "primary", size = "md", loading = false, disabled, children, ...props }, ref) => {
        return (
            <button
                ref={ref}
                disabled={disabled || loading}
                className={cn(
                    "inline-flex items-center justify-center rounded-control font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
                    variants[variant],
                    sizes[size],
                    className
                )}
                {...props}
            >
                {loading && <Loader2 size={16} className="mr-2 animate-spin" aria-hidden="true" />}
                {children}
            </button>
        );
    }
);
Button.displayName = "Button";

export { Button };
