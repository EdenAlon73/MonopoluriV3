"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
    value: T;
    label: string;
}

interface SegmentedControlProps<T extends string> {
    options: Array<SegmentedOption<T>>;
    value: T;
    onChange: (value: T) => void;
    "aria-label": string;
    className?: string;
}

export function SegmentedControl<T extends string>({
    options,
    value,
    onChange,
    className,
    ...props
}: SegmentedControlProps<T>) {
    return (
        <div
            role="radiogroup"
            aria-label={props["aria-label"]}
            className={cn(
                "flex w-full gap-1 overflow-x-auto rounded-control bg-surface-inset p-1",
                className
            )}
        >
            {options.map((option) => {
                const selected = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            "min-h-9 flex-1 whitespace-nowrap rounded-[calc(var(--radius-control)-4px)] px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50",
                            selected
                                ? "bg-white text-ink shadow-card"
                                : "text-ink-secondary hover:text-ink"
                        )}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}
