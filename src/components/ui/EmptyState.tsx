import * as React from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
    icon: React.ComponentType<{ size?: number | string; className?: string }>;
    title: string;
    description?: string;
    action?: React.ReactNode;
    className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
    return (
        <div className={cn("flex flex-col items-center justify-center gap-3 rounded-card border border-dashed border-border-strong bg-white/60 px-6 py-12 text-center", className)}>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-500">
                <Icon size={24} />
            </div>
            <div className="space-y-1">
                <p className="text-sm font-semibold text-ink">{title}</p>
                {description && <p className="text-sm text-ink-secondary">{description}</p>}
            </div>
            {action}
        </div>
    );
}
