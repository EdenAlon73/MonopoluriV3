"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface DockItemConfig {
    icon: LucideIcon;
    label: string;
    onClick?: () => void;
    className?: string;
    active?: boolean;
}

interface DockProps {
    className?: string;
    items: DockItemConfig[];
}

const DockIconButton = React.forwardRef<HTMLButtonElement, DockItemConfig>(
    ({ icon: Icon, label, onClick, className, active }, ref) => {
        const reduceMotion = useReducedMotion();
        return (
            <motion.button
                ref={ref}
                whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                onClick={onClick}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={cn(
                    "flex min-h-11 min-w-0 flex-1 sm:flex-none sm:min-w-16 flex-col items-center justify-center gap-1 rounded-control px-0.5 sm:px-2 py-1.5 transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50",
                    active
                        ? "bg-brand-50 text-brand-600"
                        : "text-ink-secondary hover:bg-surface-inset hover:text-ink",
                    className
                )}
            >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="max-w-full truncate text-[10px] font-medium leading-tight tracking-tight">{label}</span>
            </motion.button>
        );
    }
);
DockIconButton.displayName = "DockIconButton";

const Dock = React.forwardRef<HTMLDivElement, DockProps>(
    ({ items, className }, ref) => {
        return (
            <div ref={ref} className={cn("w-full flex items-center justify-center p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]", className)}>
                <nav
                    aria-label="Main navigation"
                    className={cn(
                        "flex w-full items-center justify-between gap-0.5 rounded-2xl p-1 sm:gap-1 sm:p-1.5 sm:w-auto",
                        "border border-border bg-white/95 shadow-raised backdrop-blur-lg"
                    )}
                >
                    {items.map((item) => (
                        <DockIconButton key={item.label} {...item} />
                    ))}
                </nav>
            </div>
        );
    }
);
Dock.displayName = "Dock";

export { Dock };
