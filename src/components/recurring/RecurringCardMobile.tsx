"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { RecurringTransaction } from "@/types/recurring";
import { Badge } from "@/components/ui/Badge";
import { formatSignedEuro } from "@/lib/format";
import { ownerLabel } from "@/lib/owners";

interface RecurringCardMobileProps {
    item: RecurringTransaction;
    pending: boolean;
    onEdit: () => void;
    onPause: () => void;
    onResume: () => void;
    onDelete: () => void;
}

const actionButtonClass = "h-10 flex-1 rounded-control px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 disabled:opacity-50 disabled:pointer-events-none";

export function RecurringCardMobile({ item, pending, onEdit, onPause, onResume, onDelete }: RecurringCardMobileProps) {
    const frequencyLabel = item.frequency.replace('-', ' ');
    const meta = [
        frequencyLabel.charAt(0).toUpperCase() + frequencyLabel.slice(1),
        ownerLabel(item.ownerId, item.ownerType),
        `from ${item.startDate}`,
        ...(item.endDate ? [`until ${item.endDate}`] : []),
    ].join(' · ');

    return (
        <div className="bg-white border border-border rounded-card p-4 shadow-card animate-in fade-in duration-200 motion-reduce:animate-none">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-ink break-words">{item.name}</p>
                        <Badge variant={item.status === 'active' ? 'success' : 'warning'} className="rounded-full px-2 py-0.5">
                            {item.status === 'active' ? 'Active' : 'Paused'}
                        </Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">{meta}</p>
                </div>
                <p className={cn(
                    "font-mono font-semibold tabular-nums whitespace-nowrap",
                    item.type === 'income' ? "text-success-600" : "text-ink",
                )}>
                    {formatSignedEuro(item.type, item.amount)}
                </p>
            </div>

            <div className="mt-3 flex gap-2">
                <button
                    type="button"
                    className={cn(actionButtonClass, "border border-border text-ink hover:bg-surface-inset")}
                    disabled={pending}
                    onClick={onEdit}
                >
                    Edit
                </button>
                {item.status === 'active' ? (
                    <button
                        type="button"
                        className={cn(actionButtonClass, "border border-warning-600/30 text-warning-700 hover:bg-warning-50")}
                        disabled={pending}
                        onClick={onPause}
                    >
                        {pending ? 'Working…' : 'Pause'}
                    </button>
                ) : (
                    <button
                        type="button"
                        className={cn(actionButtonClass, "border border-success-600/30 text-success-700 hover:bg-success-50")}
                        disabled={pending}
                        onClick={onResume}
                    >
                        {pending ? 'Working…' : 'Resume'}
                    </button>
                )}
                <button
                    type="button"
                    className={cn(actionButtonClass, "bg-danger-50 text-danger-600 hover:bg-danger-100")}
                    disabled={pending}
                    onClick={onDelete}
                >
                    {pending ? 'Working…' : 'Delete'}
                </button>
            </div>
        </div>
    );
}
