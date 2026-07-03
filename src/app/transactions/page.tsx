"use client";

import React, { useCallback, useMemo, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { useTransactions } from "@/hooks/useTransactions";
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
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

    return (
        <section className="rounded-xl border border-gray-200 bg-white px-3 py-3 sm:px-4 shadow-sm">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Viewing</p>
                        <div className="flex items-baseline gap-2">
                            <span className="text-lg font-semibold text-gray-900">{selectedLabel}</span>
                            <span className="text-xs text-gray-500">
                                {selectedTransactionCount} transaction{selectedTransactionCount === 1 ? '' : 's'}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1">
                        <button
                            type="button"
                            className="flex h-8 w-8 items-center justify-center rounded-md text-gray-600 hover:bg-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
                            onClick={() => previousYear !== null && onViewedYearChange(previousYear)}
                            disabled={previousYear === null}
                            aria-label="Previous year"
                        >
                            <ChevronLeft size={16} />
                        </button>
                        <span className="min-w-14 text-center text-sm font-semibold text-gray-800">{effectiveViewedYear}</span>
                        <button
                            type="button"
                            className="flex h-8 w-8 items-center justify-center rounded-md text-gray-600 hover:bg-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
                            onClick={() => nextYear !== null && onViewedYearChange(nextYear)}
                            disabled={nextYear === null}
                            aria-label="Next year"
                        >
                            <ChevronRight size={16} />
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto pb-1 lg:pb-0">
                    <div className="flex min-w-max items-center gap-1.5 whitespace-nowrap">
                        {monthsForYear.map((value) => {
                            const option = optionByValue.get(value);
                            const isCurrent = value === currentMonthKey;
                            const isSelected = value === selectedMonthKey;
                            const enabled = Boolean(option && (option.count > 0 || isCurrent));
                            const label = MONTH_LABELS[monthIndexFromMonthKey(value)] ?? value.slice(5, 7);

                            return (
                                <button
                                    key={value}
                                    type="button"
                                    className={cn(
                                        "relative h-9 min-w-14 rounded-lg px-3 text-sm font-medium transition-colors",
                                        isSelected
                                            ? "bg-[#0073ea] text-white shadow-sm"
                                            : enabled
                                                ? "text-gray-700 hover:bg-gray-100"
                                                : "cursor-not-allowed text-gray-300",
                                        isCurrent && !isSelected && "ring-1 ring-[#0073ea]/35 text-[#0073ea]"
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
                                        <span className="absolute left-1/2 top-1 -translate-x-1/2 h-1 w-1 rounded-full bg-[#0073ea]" />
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

    // Balance totals only count transactions up to today (future recurring
    // instances in the current month are excluded).
    const { totalIncome, totalExpense, net } = useMemo(() => {
        let income = 0;
        let expense = 0;
        for (const tx of transactions) {
            if (tx.date > todayIso) continue;
            if (tx.type === 'income') income += tx.amount;
            else expense += tx.amount;
        }
        return { totalIncome: income, totalExpense: expense, net: income - expense };
    }, [transactions, todayIso]);

    const monthOptions = useMemo(() => {
        return buildVisibleMonthOptions(transactions.map((tx) => tx.date), today);
    }, [transactions, today]);

    const effectiveSelectedMonthKey = monthOptions.some((option) => option.value === selectedMonthKey)
        ? selectedMonthKey
        : currentMonthKey;
    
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
            <tr key={tx.id} className="hover:bg-gray-50 transition-colors">
                <td className="p-3 text-gray-600 whitespace-nowrap">{tx.date}</td>
                <td className="p-3 font-medium break-words">{tx.name}</td>
                <td className="p-3">
                    <span
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold uppercase tracking-wide"
                        style={{ backgroundColor: `${color}1A`, color }}
                    >
                        <Icon className="w-3.5 h-3.5" style={{ color }} />
                        {resolved.name}
                    </span>
                </td>
                <td className="p-3">
                    <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full">
                        {ownerLabel(tx.ownerId, tx.ownerType)}
                    </span>
                </td>
                <td className={cn("p-3 text-right font-medium text-sm sm:text-base whitespace-nowrap", tx.type === 'income' ? "text-green-600" : "text-gray-900")}>
                    {formatSignedEuro(tx.type, tx.amount)}
                </td>
                <td className="p-3 text-right space-x-2 whitespace-nowrap">
                    {tx.recurrenceId ? (
                        <button
                            className="text-xs px-2 py-1 rounded-md border border-gray-200 hover:bg-gray-100"
                            onClick={() => handleEditInManager(tx.recurrenceId!)}
                        >
                            Edit in Manager
                        </button>
                    ) : (
                        <button
                            className="text-xs px-2 py-1 rounded-md border border-gray-200 hover:bg-gray-100"
                            onClick={() => setEditingTx(tx)}
                        >
                            Edit
                        </button>
                    )}
                    <button
                        className="text-xs px-2 py-1 rounded-md border border-red-200 text-red-600 hover:bg-red-50"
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
    
    if (loading) return <div>Loading transactions...</div>;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold text-[#323338]">Transactions</h2>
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                    <CardHeader className="pb-2"><span className="text-sm text-gray-500">Total Expenses</span></CardHeader>
                    <CardContent><span className="text-2xl font-bold">{formatEuro(totalExpense)}</span></CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><span className="text-sm text-gray-500">Total Income</span></CardHeader>
                    <CardContent><span className="text-2xl font-bold text-green-600">{formatEuro(totalIncome)}</span></CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><span className="text-sm text-gray-500">Net Balance</span></CardHeader>
                    <CardContent><span className="text-2xl font-bold text-[#0073ea]">{formatEuro(net)}</span></CardContent>
                </Card>
            </div>

            <Card className="hidden md:block">
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                    <table className="w-full min-w-[780px] text-left text-sm">
                        <thead className="bg-gray-50 text-gray-500 text-sm">
                            <tr>
                                <th className="p-4 rounded-tl-xl cursor-pointer hover:bg-gray-100" onClick={() => handleSort('date')}>
                                    <div className="flex items-center gap-1">
                                        Date <SortIcon field="date" activeField={sortField} direction={sortDirection} />
                                    </div>
                                </th>
                                <th className="p-4 cursor-pointer hover:bg-gray-100" onClick={() => handleSort('name')}>
                                    <div className="flex items-center gap-1">
                                        Name <SortIcon field="name" activeField={sortField} direction={sortDirection} />
                                    </div>
                                </th>
                                <th className="p-4 cursor-pointer hover:bg-gray-100" onClick={() => handleSort('categoryName')}>
                                    <div className="flex items-center gap-1">
                                        Category <SortIcon field="categoryName" activeField={sortField} direction={sortDirection} />
                                    </div>
                                </th>
                                <th className="p-4 cursor-pointer hover:bg-gray-100" onClick={() => handleSort('ownerType')}>
                                    <div className="flex items-center gap-1">
                                        Owner <SortIcon field="ownerType" activeField={sortField} direction={sortDirection} />
                                    </div>
                                </th>
                                <th className="p-4 text-right cursor-pointer hover:bg-gray-100" onClick={() => handleSort('amount')}>
                                    <div className="flex items-center justify-end gap-1">
                                        Amount <SortIcon field="amount" activeField={sortField} direction={sortDirection} />
                                    </div>
                                </th>
                                <th className="p-4 text-right rounded-tr-xl">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {sortedTransactions.length === 0 ? (
                                <tr><td colSpan={6} className="p-8 text-center text-gray-400">No transactions this month. Add one!</td></tr>
                            ) : groupByDate ? (
                                groupedTransactions.flatMap((group) => [
                                    <tr key={`h-${group.date}`} className="bg-gray-50">
                                        <td colSpan={6} className="px-4 py-2 text-xs font-semibold tracking-wider text-gray-500 uppercase">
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
                    <label className="text-sm font-medium text-gray-700 whitespace-nowrap">Sort by:</label>
                    <select
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={sortField}
                        onChange={(e) => setSortField(e.target.value as SortField)}
                    >
                        <option value="date">Date</option>
                        <option value="name">Name</option>
                        <option value="categoryName">Category</option>
                        <option value="ownerType">Owner</option>
                        <option value="amount">Amount</option>
                    </select>
                    <button
                        type="button"
                        className="p-2 border border-gray-300 rounded-lg hover:bg-gray-100"
                        onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
                        aria-label={sortDirection === 'asc' ? 'Sort ascending' : 'Sort descending'}
                    >
                        {sortDirection === 'asc' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                </div>

                {sortedTransactions.length === 0 ? (
                    <div className="p-8 text-center text-gray-400 bg-white border border-gray-200 rounded-xl">
                        No transactions this month. Add one!
                    </div>
                ) : groupByDate ? (
                    <div className="space-y-5">
                        {groupedTransactions.map((group) => (
                            <div key={group.date} className="space-y-1.5">
                                <h3 className="text-xs font-semibold tracking-wider text-gray-500 uppercase px-1">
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
