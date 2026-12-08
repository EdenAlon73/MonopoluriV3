"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton, SkeletonListRow, SkeletonStatCard } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import { useTransactions } from "@/hooks/useTransactions";
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Receipt } from "lucide-react";
import { Transaction } from "@/types/transactions";
import { EditTransactionModal } from "@/components/modals/EditTransactionModal";
import { getCreatedAtSeconds, resolveCategoryForTransaction } from "@/lib/transactionHelpers";
import { formatDayLabel, formatEuro, formatSignedEuro } from "@/lib/format";
import { ownerLabel } from "@/lib/owners";
import { getCategoryColor, getCategoryIcon } from "@/lib/categoryIcons";
import { TransactionCardMobile } from "@/components/transactions/TransactionCardMobile";
import { useRouter } from "next/navigation";
import { buildVisibleMonthOptions, getCurrentMonthKey, monthKeyToLabel, toLocalIsoDate, type MonthOption } from "@/lib/datePolicy";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/contexts/ToastContext";

type SortField = 'date' | 'name' | 'categoryName' | 'ownerType' | 'amount';
type SortDirection = 'asc' | 'desc';

interface SortIconProps {
    field: SortField;
    activeField: SortField;
    direction: SortDirection;
}

function SortIcon({ field, activeField, direction }: SortIconProps) {
    if (activeField !== field) return null;
    return direction === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function monthKey(year: number, monthIndex: number): string {
    return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

function yearFromMonthKey(value: string): number {
    return Number(value.slice(0, 4));
}

function monthIndexFromMonthKey(value: string): number {
    return Number(value.slice(5, 7)) - 1;
}

type MonthTimelineProps = {
    monthOptions: MonthOption[];
    currentMonthKey: string;
    selectedMonthKey: string;
    selectedTransactionCount: number;
    viewedYear: number;
    onViewedYearChange: (year: number) => void;
    onSelectMonth: (monthKey: string) => void;
};

function MonthTimeline({
    monthOptions,
    currentMonthKey,
    selectedMonthKey,
    selectedTransactionCount,
    viewedYear,
    onViewedYearChange,
    onSelectMonth,
}: MonthTimelineProps) {
    const currentYear = yearFromMonthKey(currentMonthKey);
    const currentMonthIndex = monthIndexFromMonthKey(currentMonthKey);
    const optionByValue = useMemo(() => new Map(monthOptions.map((option) => [option.value, option])), [monthOptions]);
    const availableYears = useMemo(() => {
        const years = new Set<number>([currentYear]);
        for (const option of monthOptions) {
            years.add(yearFromMonthKey(option.value));
        }
        return Array.from(years).sort((a, b) => a - b);
    }, [currentYear, monthOptions]);
    const effectiveViewedYear = availableYears.includes(viewedYear) ? viewedYear : currentYear;
    const viewedYearIndex = availableYears.indexOf(effectiveViewedYear);
    const previousYear = viewedYearIndex > 0 ? availableYears[viewedYearIndex - 1] : null;
    const nextYear = viewedYearIndex >= 0 && viewedYearIndex < availableYears.length - 1
        ? availableYears[viewedYearIndex + 1]
        : null;

    const monthsForYear = useMemo(() => {
        if (effectiveViewedYear === currentYear) {
            return Array.from({ length: currentMonthIndex + 1 }, (_, monthIndex) => monthKey(effectiveViewedYear, monthIndex));
        }

        return monthOptions
            .map((option) => option.value)
            .filter((value) => yearFromMonthKey(value) === effectiveViewedYear)
            .sort();
    }, [currentMonthIndex, currentYear, effectiveViewedYear, monthOptions]);

    const selectedLabel = monthKeyToLabel(selectedMonthKey);
    const selectedPillRef = useRef<HTMLButtonElement>(null);

    // Keep the selected month pill in view (the row scrolls horizontally).
    useEffect(() => {
        selectedPillRef.current?.scrollIntoView({ inline: 'center', block: 'nearest' });
    }, [selectedMonthKey, effectiveViewedYear]);

    return (
        <section className="rounded-card border border-border bg-white px-3 py-3 sm:px-4 shadow-card">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Viewing</p>
                        <div className="flex items-baseline gap-2">
                            <span className="text-lg font-semibold text-ink">{selectedLabel}</span>
                            <span className="text-xs text-ink-secondary">
                                {selectedTransactionCount} transaction{selectedTransactionCount === 1 ? '' : 's'}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-1 rounded-control border border-border bg-surface-subtle p-1">
                        <button
                            type="button"
                            className="flex h-9 w-9 items-center justify-center rounded-md text-ink-secondary hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
                            onClick={() => previousYear !== null && onViewedYearChange(previousYear)}
                            disabled={previousYear === null}
                            aria-label="Previous year"
                        >
                            <ChevronLeft size={16} />
                        </button>
                        <span className="min-w-14 text-center text-sm font-semibold text-ink">{effectiveViewedYear}</span>
                        <button
                            type="button"
                            className="flex h-9 w-9 items-center justify-center rounded-md text-ink-secondary hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
                            onClick={() => nextYear !== null && onViewedYearChange(nextYear)}
                            disabled={nextYear === null}
                            aria-label="Next year"
                        >
                            <ChevronRight size={16} />
                        </button>
                    </div>
                </div>

                <div
                    className="overflow-x-auto pb-1 lg:pb-0"
                    style={{ maskImage: 'linear-gradient(to right, transparent, black 16px, black calc(100% - 16px), transparent)' }}
                >
                    <div className="flex min-w-max items-center gap-1.5 whitespace-nowrap px-2">
                        {monthsForYear.map((value) => {
                            const option = optionByValue.get(value);
                            const isCurrent = value === currentMonthKey;
                            const isSelected = value === selectedMonthKey;
                            const enabled = Boolean(option && (option.count > 0 || isCurrent));
                            const label = MONTH_LABELS[monthIndexFromMonthKey(value)] ?? value.slice(5, 7);

                            return (
                                <button
                                    key={value}
                                    ref={isSelected ? selectedPillRef : undefined}
                                    type="button"
                                    className={cn(
                                        "relative h-11 min-w-14 rounded-control px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50",
                                        isSelected
                                            ? "bg-brand-500 text-white shadow-card"
                                            : enabled
                                                ? "text-ink hover:bg-surface-inset"
                                                : "cursor-not-allowed text-ink-muted/60",
                                        isCurrent && !isSelected && "ring-1 ring-brand-500/35 text-brand-600"
                                    )}
                                    disabled={!enabled}
                                    onClick={() => {
                                        if (!enabled) return;
                                        onSelectMonth(value);
                                    }}
                                    aria-pressed={isSelected}
                                >
                                    {label}
                                    {isCurrent && !isSelected && (
                                        <span className="absolute left-1/2 top-1.5 -translate-x-1/2 h-1 w-1 rounded-full bg-brand-500" />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
}

export default function TransactionsPage() {
    const router = useRouter();
    const { transactions, loading, updateTransaction, deleteTransaction } = useTransactions();
    const confirm = useConfirm();
    const { showToast } = useToast();
    // Derived from the ISO string so it stays referentially stable within a day
    // but refreshes if the app is left open past midnight.
    const todayIso = toLocalIsoDate();
    const today = useMemo(() => new Date(todayIso + 'T00:00:00'), [todayIso]);
    const currentMonthKey = useMemo(() => getCurrentMonthKey(today), [today]);
    
    const [selectedMonthKey, setSelectedMonthKey] = useState(currentMonthKey);
    const [viewedYear, setViewedYear] = useState(yearFromMonthKey(currentMonthKey));
    const [sortField, setSortField] = useState<SortField>('date');
    const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
    const [editingTx, setEditingTx] = useState<Transaction | null>(null);

    const getResolvedCategory = useCallback((tx: Transaction) => resolveCategoryForTransaction({
        type: tx.type,
        categoryId: tx.categoryId,
        categoryName: tx.categoryName,
    }), []);
    const getCategoryLabel = useCallback((tx: Transaction) => getResolvedCategory(tx).name, [getResolvedCategory]);

    const handleDelete = async (tx: Transaction) => {
        const confirmed = await confirm({
            title: 'Delete transaction',
            message: tx.recurrenceId
                ? 'Delete this recurring occurrence for this month only?'
                : `Delete "${tx.name}"? This cannot be undone.`,
            confirmLabel: 'Delete',
            destructive: true,
        });
        if (!confirmed) return;
        try {
            await deleteTransaction(tx.id);
        } catch (error) {
            console.error('Failed to delete transaction:', error);
            showToast({ variant: 'error', message: 'Failed to delete the transaction. Please try again.' });
        }
    };

    const handleEditInManager = (recurrenceId: string) =>
        router.push(`/recurring?edit=${recurrenceId}`);

    // All-time running balance, counting transactions up to today (future
    // recurring instances in the current month are excluded).
    const net = useMemo(() => {
        let balance = 0;
        for (const tx of transactions) {
            if (tx.date > todayIso) continue;
            balance += tx.type === 'income' ? tx.amount : -tx.amount;
        }
        return balance;
    }, [transactions, todayIso]);

    const monthOptions = useMemo(() => {
        return buildVisibleMonthOptions(transactions.map((tx) => tx.date), today);
    }, [transactions, today]);

    const effectiveSelectedMonthKey = monthOptions.some((option) => option.value === selectedMonthKey)
        ? selectedMonthKey
        : currentMonthKey;

    // Selected-month totals, also excluding scheduled future instances.
    const { monthIncome, monthExpense, monthSavingsRate } = useMemo(() => {
        let income = 0;
        let expense = 0;
        for (const tx of transactions) {
            if (!tx.date.startsWith(`${effectiveSelectedMonthKey}-`)) continue;
            if (tx.date > todayIso) continue;
            if (tx.type === 'income') income += tx.amount;
            else expense += tx.amount;
        }
        const rate = income > 0 ? Math.round(((income - expense) / income) * 100) : null;
        return { monthIncome: income, monthExpense: expense, monthSavingsRate: rate };
    }, [transactions, effectiveSelectedMonthKey, todayIso]);

    // Filter by selected month
    const filteredTransactions = useMemo(() => {
        return transactions.filter(t => t.date.startsWith(`${effectiveSelectedMonthKey}-`));
    }, [effectiveSelectedMonthKey, transactions]);
    
    // Sort transactions
    const sortedTransactions = useMemo(() => {
        const getValue = (tx: Transaction, field: SortField): string | number => {
            switch (field) {
                case 'amount':
                    return tx.amount;
                case 'categoryName':
                    return getCategoryLabel(tx);
                default:
                    return tx[field] ?? '';
            }
        };

        return [...filteredTransactions].sort((a, b) => {
            if (sortField === 'date') {
                if (a.date === b.date) {
                    const aCreated = getCreatedAtSeconds(a.createdAt);
                    const bCreated = getCreatedAtSeconds(b.createdAt);
                    return sortDirection === 'asc' ? aCreated - bCreated : bCreated - aCreated;
                }
            }
            const aVal = getValue(a, sortField);
            const bVal = getValue(b, sortField);

            if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
            if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
            return 0;
        });
    }, [filteredTransactions, getCategoryLabel, sortField, sortDirection]);
    
    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortDirection('asc');
        }
    };

    const groupByDate = sortField === 'date';

    const groupedTransactions = useMemo(() => {
        if (!groupByDate) return [] as Array<{ date: string; items: Transaction[] }>;
        const groups = new Map<string, Transaction[]>();
        for (const tx of sortedTransactions) {
            const key = tx.date;
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key)!.push(tx);
        }
        return Array.from(groups.entries()).map(([date, items]) => ({ date, items }));
    }, [groupByDate, sortedTransactions]);

    const renderDesktopRow = (tx: Transaction) => {
        const resolved = getResolvedCategory(tx);
        const Icon = getCategoryIcon(resolved.id);
        const color = getCategoryColor(resolved.id);
        return (
            <tr key={tx.id} className="hover:bg-surface-subtle transition-colors">
                <td className="p-3 text-ink-secondary whitespace-nowrap">{tx.date}</td>
                <td className="p-3 font-medium break-words">{tx.name}</td>
                <td className="p-3">
                    <Badge color={color} icon={<Icon className="w-3.5 h-3.5" style={{ color }} />} className="uppercase tracking-wide">
                        {resolved.name}
                    </Badge>
                </td>
                <td className="p-3">
                    <Badge variant="neutral" className="rounded-full font-medium">
                        {ownerLabel(tx.ownerId, tx.ownerType)}
                    </Badge>
                </td>
                <td className={cn("p-3 text-right font-mono font-medium tabular-nums text-sm sm:text-base whitespace-nowrap", tx.type === 'income' ? "text-success-600" : "text-ink")}>
                    {formatSignedEuro(tx.type, tx.amount)}
                </td>
                <td className="p-3 text-right space-x-2 whitespace-nowrap">
                    {tx.recurrenceId ? (
                        <button
                            className="text-xs px-3 py-2 rounded-control border border-border hover:bg-surface-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50"
                            onClick={() => handleEditInManager(tx.recurrenceId!)}
                        >
                            Edit in Manager
                        </button>
                    ) : (
                        <button
                            className="text-xs px-3 py-2 rounded-control border border-border hover:bg-surface-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50"
                            onClick={() => setEditingTx(tx)}
                        >
                            Edit
                        </button>
                    )}
                    <button
                        className="text-xs px-3 py-2 rounded-control bg-danger-50 text-danger-600 hover:bg-danger-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger-500/50"
                        onClick={() => handleDelete(tx)}
                    >
                        Delete
                    </button>
                </td>
            </tr>
        );
    };

    const formatDateHeader = (iso: string) => {
        const d = new Date(iso + 'T00:00:00');
        if (Number.isNaN(d.getTime())) return iso;
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        const diffDays = Math.round((startOfToday.getTime() - startOfDate.getTime()) / 86400000);
        const dateLabel = formatDayLabel(iso);
        if (diffDays === 0) return `TODAY, ${dateLabel.toUpperCase()}`;
        if (diffDays === 1) return `YESTERDAY, ${dateLabel.toUpperCase()}`;
        return dateLabel.toUpperCase();
    };
    
    if (loading) {
        return (
            <div className="space-y-6">
                <h2 className="text-2xl sm:text-3xl font-bold text-ink">Transactions</h2>
                <Skeleton className="h-24 w-full rounded-card" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <SkeletonStatCard />
                    <SkeletonStatCard />
                    <SkeletonStatCard />
                </div>
                <div className="space-y-3">
                    {Array.from({ length: 5 }, (_, i) => <SkeletonListRow key={i} />)}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-2xl sm:text-3xl font-bold text-ink">Transactions</h2>
            </div>
            
            <MonthTimeline
                monthOptions={monthOptions}
                currentMonthKey={currentMonthKey}
                selectedMonthKey={effectiveSelectedMonthKey}
                selectedTransactionCount={sortedTransactions.length}
                viewedYear={viewedYear}
                onViewedYearChange={setViewedYear}
                onSelectMonth={(value) => {
                    setSelectedMonthKey(value);
                    setViewedYear(yearFromMonthKey(value));
                }}
            />

            {/* Mobile: one compact 3-column strip so the list stays above the fold */}
            <Card className="md:hidden">
                <div className="grid grid-cols-3 divide-x divide-border">
                    <div className="px-3 py-4 text-center">
                        <p className="text-[11px] font-medium text-ink-secondary">Net · All time</p>
                        <p className={cn(
                            "mt-1 font-mono text-sm font-bold tabular-nums",
                            net < 0 ? "text-danger-600" : "text-success-600"
                        )}>{formatEuro(net)}</p>
                    </div>
                    <div className="px-3 py-4 text-center">
                        <p className="text-[11px] font-medium text-ink-secondary">Saved</p>
                        <p className={cn(
                            "mt-1 font-mono text-sm font-bold tabular-nums",
                            monthSavingsRate === null ? "text-ink-muted" : monthSavingsRate < 0 ? "text-danger-600" : "text-ink"
                        )}>
                            {monthSavingsRate === null ? '—' : `${monthSavingsRate}%`}
                        </p>
                    </div>
                    <div className="px-3 py-4 text-center">
                        <p className="text-[11px] font-medium text-ink-secondary">In / Out</p>
                        <p className="mt-1 font-mono text-xs font-bold tabular-nums text-success-600">{formatEuro(monthIncome)}</p>
                        <p className="font-mono text-xs font-bold tabular-nums text-ink">{formatEuro(monthExpense)}</p>
                    </div>
                </div>
            </Card>

            {/* Desktop: three stat cards */}
            <div className="hidden md:grid grid-cols-3 gap-6">
                <Card className="p-5">
                    <p className="text-sm text-ink-secondary">Net Balance <span className="text-ink-muted">· All time</span></p>
                    <p className={cn(
                        "mt-2 font-mono text-2xl font-bold tabular-nums",
                        net < 0 ? "text-danger-600" : "text-success-600"
                    )}>{formatEuro(net)}</p>
                </Card>
                <Card className="p-5">
                    <p className="text-sm text-ink-secondary">Savings Rate <span className="text-ink-muted">· {monthKeyToLabel(effectiveSelectedMonthKey)}</span></p>
                    <p className={cn(
                        "mt-2 font-mono text-2xl font-bold tabular-nums",
                        monthSavingsRate === null ? "text-ink-muted" : monthSavingsRate < 0 ? "text-danger-600" : "text-ink"
                    )}>
                        {monthSavingsRate === null ? '—' : `${monthSavingsRate}%`}
                    </p>
                </Card>
                <Card className="p-5">
                    <p className="text-sm text-ink-secondary">{monthKeyToLabel(effectiveSelectedMonthKey)}</p>
                    <div className="mt-2 space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs text-ink-secondary">Income</span>
                            <span className="font-mono text-base font-bold tabular-nums text-success-600">{formatEuro(monthIncome)}</span>
                        </div>
                        <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs text-ink-secondary">Expenses</span>
                            <span className="font-mono text-base font-bold tabular-nums text-ink">{formatEuro(monthExpense)}</span>
                        </div>
                    </div>
                </Card>
            </div>

            <Card className="hidden md:block">
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                    <table className="w-full min-w-[780px] text-left text-sm">
                        <thead className="bg-surface-inset text-ink-secondary text-sm">
                            <tr>
                                {([
                                    { field: 'date' as const, label: 'Date', align: 'left' },
                                    { field: 'name' as const, label: 'Name', align: 'left' },
                                    { field: 'categoryName' as const, label: 'Category', align: 'left' },
                                    { field: 'ownerType' as const, label: 'Owner', align: 'left' },
                                    { field: 'amount' as const, label: 'Amount', align: 'right' },
                                ]).map(({ field, label, align }) => (
                                    <th
                                        key={field}
                                        className={cn("p-0", align === 'right' && "text-right")}
                                        aria-sort={sortField === field ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => handleSort(field)}
                                            className={cn(
                                                "flex w-full items-center gap-1 p-4 font-medium hover:bg-border/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500/50",
                                                align === 'right' && "justify-end"
                                            )}
                                        >
                                            {label} <SortIcon field={field} activeField={sortField} direction={sortDirection} />
                                        </button>
                                    </th>
                                ))}
                                <th className="p-4 text-right font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {sortedTransactions.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="p-6">
                                        <EmptyState
                                            icon={Receipt}
                                            title="No transactions this month"
                                            description="Tap the + button to add your first one."
                                            className="border-0 bg-transparent"
                                        />
                                    </td>
                                </tr>
                            ) : groupByDate ? (
                                groupedTransactions.flatMap((group) => [
                                    <tr key={`h-${group.date}`} className="bg-surface-subtle">
                                        <td colSpan={6} className="px-4 py-2 text-xs font-semibold tracking-wider text-ink-secondary uppercase">
                                            {formatDateHeader(group.date)}
                                        </td>
                                    </tr>,
                                    ...group.items.map(tx => renderDesktopRow(tx)),
                                ])
                            ) : (
                                sortedTransactions.map(tx => renderDesktopRow(tx))
                            )}
                        </tbody>
                    </table>
                    </div>
                </CardContent>
            </Card>

            {/* Mobile view: sort control + card list */}
            <div className="md:hidden space-y-3">
                <div className="flex items-center gap-2">
                    <label htmlFor="mobile-sort" className="text-sm font-medium text-ink whitespace-nowrap">Sort by:</label>
                    <div className="flex-1">
                        <Select
                            id="mobile-sort"
                            value={sortField}
                            onChange={(e) => setSortField(e.target.value as SortField)}
                        >
                            <option value="date">Date</option>
                            <option value="name">Name</option>
                            <option value="categoryName">Category</option>
                            <option value="ownerType">Owner</option>
                            <option value="amount">Amount</option>
                        </Select>
                    </div>
                    <button
                        type="button"
                        className="flex h-11 w-11 items-center justify-center rounded-control border border-border bg-white hover:bg-surface-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50"
                        onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
                        aria-label={sortDirection === 'asc' ? 'Sorted ascending — tap to sort descending' : 'Sorted descending — tap to sort ascending'}
                    >
                        {sortDirection === 'asc' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                </div>

                {sortedTransactions.length === 0 ? (
                    <EmptyState
                        icon={Receipt}
                        title="No transactions this month"
                        description="Tap the + button to add your first one."
                    />
                ) : groupByDate ? (
                    <div className="space-y-5">
                        {groupedTransactions.map((group) => (
                            <div key={group.date} className="space-y-1.5">
                                <h3 className="text-xs font-semibold tracking-wider text-ink-secondary uppercase px-1">
                                    {formatDateHeader(group.date)}
                                </h3>
                                {group.items.map((tx) => (
                                    <TransactionCardMobile
                                        key={tx.id}
                                        transaction={tx}
                                        onEdit={setEditingTx}
                                        onDelete={handleDelete}
                                        onEditInManager={handleEditInManager}
                                        hideDate
                                    />
                                ))}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="space-y-3">
                        {sortedTransactions.map((tx) => (
                            <TransactionCardMobile
                                key={tx.id}
                                transaction={tx}
                                onEdit={setEditingTx}
                                onDelete={handleDelete}
                                onEditInManager={handleEditInManager}
                            />
                        ))}
                    </div>
                )}
            </div>

            <EditTransactionModal
                isOpen={!!editingTx}
                transaction={editingTx}
                onClose={() => setEditingTx(null)}
                onSave={async (id, tx) => {
                    await updateTransaction(id, tx);
                }}
            />
        </div>
    );
}
