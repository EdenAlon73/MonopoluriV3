"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { getCategoryColor, getCategoryIcon } from "@/lib/categoryIcons";
import { Transaction } from "@/types/transactions";
import { resolveCategoryForTransaction } from "@/lib/transactionHelpers";
import { APP_LOCALE, formatSignedEuro } from "@/lib/format";
import { ownerLabel } from "@/lib/owners";
import { Badge } from "@/components/ui/Badge";

interface TransactionCardMobileProps {
    transaction: Transaction;
    onEdit: (tx: Transaction) => void;
    onDelete: (tx: Transaction) => void;
    onEditInManager: (recurrenceId: string) => void;
    hideDate?: boolean;
}

function formatDateLabel(iso: string) {
    const d = new Date(iso + "T00:00:00");
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(APP_LOCALE, { month: "short", day: "numeric" });
}

export function TransactionCardMobile({
    transaction: tx,
    onEdit,
    onDelete,
    onEditInManager,
    hideDate = false,
}: TransactionCardMobileProps) {
    const resolved = resolveCategoryForTransaction({
        type: tx.type,
        categoryId: tx.categoryId,
        categoryName: tx.categoryName,
    });
    const color = getCategoryColor(resolved.id);
    const iconElement = React.createElement(getCategoryIcon(resolved.id), {
        className: "w-5 h-5",
        style: { color },
    });
    const isIncome = tx.type === "income";
    const ownerText = ownerLabel(tx.ownerId, tx.ownerType);

    return (
        <div className="bg-white border border-border rounded-card p-4 shadow-card animate-in fade-in duration-200 motion-reduce:animate-none">
            <div className="flex items-start gap-3">
                <div
                    className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: `${color}1A` }}
                >
                    {iconElement}
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                        <p className="font-semibold text-ink break-words">{tx.name}</p>
                        <p
                            className={cn(
                                "font-mono font-semibold tabular-nums whitespace-nowrap",
                                isIncome ? "text-success-600" : "text-ink",
                            )}
                        >
                            {formatSignedEuro(tx.type, tx.amount)}
                        </p>
                    </div>

                    <div className="mt-1.5 flex items-center gap-2 flex-wrap text-xs">
                        <Badge color={color} className="uppercase tracking-wide px-2 py-0.5">
                            {resolved.name}
                        </Badge>
                        {!hideDate && (
                            <>
                                <span className="text-border-strong">·</span>
                                <span className="text-ink-secondary">{formatDateLabel(tx.date)}</span>
                            </>
                        )}
                        <span className="text-border-strong">·</span>
                        <Badge variant="neutral" className="rounded-full px-2 py-0.5 font-medium">
                            {ownerText}
                        </Badge>
                    </div>
                </div>
            </div>

            <div className="mt-3 flex justify-end gap-2">
                {tx.recurrenceId ? (
                    <button
                        type="button"
                        className="h-10 rounded-control border border-border px-4 text-sm font-medium text-ink hover:bg-surface-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50"
                        onClick={() => onEditInManager(tx.recurrenceId!)}
                    >
                        Edit in Manager
                    </button>
                ) : (
                    <button
                        type="button"
                        className="h-10 rounded-control border border-border px-4 text-sm font-medium text-ink hover:bg-surface-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50"
                        onClick={() => onEdit(tx)}
                    >
                        Edit
                    </button>
                )}
                <button
                    type="button"
                    className="h-10 rounded-control bg-danger-50 px-4 text-sm font-medium text-danger-600 hover:bg-danger-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger-500/50"
                    onClick={() => onDelete(tx)}
                >
                    Delete
                </button>
            </div>
        </div>
    );
}
