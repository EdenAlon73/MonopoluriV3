import * as React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={cn("animate-pulse rounded-md bg-surface-inset", className)}
            aria-hidden="true"
            {...props}
        />
    );
}

export function SkeletonStatCard() {
    return (
        <div className="rounded-card border border-border bg-white p-4 sm:p-5 shadow-card space-y-3" aria-busy="true">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-32" />
        </div>
    );
}

export function SkeletonListRow() {
    return (
        <div className="rounded-card border border-border bg-white p-4 shadow-card flex items-center gap-3" aria-busy="true">
            <Skeleton className="h-10 w-10 rounded-lg flex-shrink-0" />
            <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/5" />
                <Skeleton className="h-3 w-3/5" />
            </div>
            <Skeleton className="h-5 w-16" />
        </div>
    );
}

export function SkeletonChart({ className }: { className?: string }) {
    return (
        <div className={cn("rounded-card border border-border bg-white p-4 sm:p-5 shadow-card space-y-4", className)} aria-busy="true">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-56 w-full rounded-lg" />
        </div>
    );
}
