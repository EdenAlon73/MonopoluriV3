"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface FieldProps {
    label: string;
    htmlFor: string;
    hint?: string;
    error?: string;
    className?: string;
    children: React.ReactNode;
}

// Label + control wrapper that guarantees label/id wiring.
export function Field({ label, htmlFor, hint, error, className, children }: FieldProps) {
    return (
        <div className={cn("space-y-1.5", className)}>
            <label htmlFor={htmlFor} className="block text-xs font-medium text-ink-secondary">
                {label}
            </label>
            {children}
            {error ? (
                <p className="text-xs text-danger-600">{error}</p>
            ) : hint ? (
                <p className="text-xs text-ink-muted">{hint}</p>
            ) : null}
        </div>
    );
}
