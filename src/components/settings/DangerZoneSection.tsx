"use client";

import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { Transaction } from '@/types/transactions';
import { useUser } from '@/contexts/UserContext';
import { useToast } from '@/contexts/ToastContext';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { useClampedDateRange } from '@/hooks/useClampedDateRange';
import { deleteAllData, deleteTransactionsInRange } from '@/lib/dataMaintenance';
import {
    buildVisibleMonthOptions,
    getCurrentMonthEndIsoDate,
    getCurrentMonthStartIsoDate,
    minIsoDate,
    toLocalIsoDate,
} from '@/lib/datePolicy';

type DeleteMode = 'all' | 'month' | 'range';

const DELETE_MODES: Array<{ value: DeleteMode; label: string }> = [
    { value: 'all', label: 'All Data' },
    { value: 'month', label: 'Month' },
    { value: 'range', label: 'Date Range' },
];

interface DangerZoneSectionProps {
    transactions: Transaction[];
}

export function DangerZoneSection({ transactions }: DangerZoneSectionProps) {
    const { currentUser } = useUser();
    const { showToast } = useToast();
    const confirm = useConfirm();
    const [deleteMode, setDeleteMode] = useState<DeleteMode>('all');
    const [selectedDeleteMonth, setSelectedDeleteMonth] = useState('');
    const [includeGoals, setIncludeGoals] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const todayISO = useMemo(() => toLocalIsoDate(), []);
    const currentMonthEndISO = useMemo(() => getCurrentMonthEndIsoDate(), []);
    const defaultStartISO = useMemo(() => getCurrentMonthStartIsoDate(), []);
    const {
        start: deleteRangeStart,
        end: deleteRangeEnd,
        setStart: setDeleteRangeStart,
        setEnd: setDeleteRangeEnd,
    } = useClampedDateRange(defaultStartISO, todayISO, currentMonthEndISO);

    const transactionMonthOptions = useMemo(() => {
        return buildVisibleMonthOptions(transactions.map((tx) => tx.date));
    }, [transactions]);

    // Derived, not synced: falls back to the newest month while options load.
    const effectiveDeleteMonth = transactionMonthOptions.some((month) => month.value === selectedDeleteMonth)
        ? selectedDeleteMonth
        : (transactionMonthOptions[0]?.value ?? '');

    const runDeleteAll = async () => {
        if (deleting) return;
        setDeleting(true);
        try {
            await deleteAllData({ includeGoals });
            showToast({
                variant: 'success',
                message: includeGoals
                    ? 'Transactions, recurring data, and goals deleted successfully'
                    : 'Transactions and recurring data deleted successfully',
            });
        } catch (err) {
            console.error(err);
            showToast({ variant: 'error', message: 'Error deleting transactions' });
        } finally {
            setDeleting(false);
        }
    };

    const runDeleteRange = async (startDate: string, endDate: string, rangeLabel: string) => {
        if (deleting) return;
        setDeleting(true);
        try {
            const deletedCount = await deleteTransactionsInRange(startDate, endDate);
            if (deletedCount === 0) {
                showToast({ variant: 'error', message: `No transactions found in ${rangeLabel}` });
                return;
            }
            showToast({
                variant: 'success',
                message: `Deleted ${deletedCount} transaction${deletedCount === 1 ? '' : 's'} in ${rangeLabel}`,
            });
        } catch (err) {
            console.error(err);
            showToast({ variant: 'error', message: 'Error deleting transactions in selected range' });
        } finally {
            setDeleting(false);
        }
    };

    const handleDeleteData = async () => {
        if (!currentUser) {
            showToast({ variant: 'error', message: 'Please sign in first' });
            return;
        }

        if (deleteMode === 'all') {
            const confirmed = await confirm({
                title: includeGoals ? 'Delete all data' : 'Delete all transactions',
                message: includeGoals
                    ? 'Delete all transactions and goals? This cannot be undone.'
                    : 'Delete all transactions? This cannot be undone.',
                confirmLabel: 'Delete everything',
                destructive: true,
            });
            if (!confirmed) return;
            await runDeleteAll();
            return;
        }

        if (deleteMode === 'month') {
            if (!effectiveDeleteMonth) {
                showToast({ variant: 'error', message: 'Please select a month to delete' });
                return;
            }
            const [yearStr, monthStr] = effectiveDeleteMonth.split('-');
            const year = Number(yearStr);
            const month = Number(monthStr);
            if (!yearStr || !monthStr || Number.isNaN(year) || Number.isNaN(month)) {
                showToast({ variant: 'error', message: 'Invalid month selected' });
                return;
            }

            const paddedMonth = monthStr.padStart(2, '0');
            const lastDay = new Date(year, month, 0).getDate();
            const startDate = `${yearStr}-${paddedMonth}-01`;
            const endDate = `${yearStr}-${paddedMonth}-${String(lastDay).padStart(2, '0')}`;
            const monthLabel = transactionMonthOptions.find((option) => option.value === effectiveDeleteMonth)?.label ?? effectiveDeleteMonth;

            const confirmed = await confirm({
                title: 'Delete month',
                message: `Delete all transactions in ${monthLabel}? This cannot be undone.`,
                confirmLabel: 'Delete',
                destructive: true,
            });
            if (!confirmed) return;
            await runDeleteRange(startDate, endDate, monthLabel);
            return;
        }

        if (!deleteRangeStart || !deleteRangeEnd) {
            showToast({ variant: 'error', message: 'Please select a valid date range' });
            return;
        }
        const confirmed = await confirm({
            title: 'Delete date range',
            message: `Delete all transactions from ${deleteRangeStart} to ${deleteRangeEnd}? This cannot be undone.`,
            confirmLabel: 'Delete',
            destructive: true,
        });
        if (!confirmed) return;
        await runDeleteRange(deleteRangeStart, deleteRangeEnd, `${deleteRangeStart} to ${deleteRangeEnd}`);
    };

    const isDeleteSelectionInvalid = deleteMode === 'month'
        ? !effectiveDeleteMonth
        : deleteMode === 'range'
            ? !deleteRangeStart || !deleteRangeEnd
            : false;

    const deleteActionLabel = deleteMode === 'all'
        ? 'Delete all data'
        : deleteMode === 'month'
            ? 'Delete selected month'
            : 'Delete selected range';

    return (
        <div className="space-y-3">
            <div>
                <h4 className="text-sm font-semibold text-red-700">Danger Zone</h4>
                <p className="text-xs text-gray-500">Delete all data or only transactions from a selected month/date range.</p>
            </div>

            <div className="space-y-2">
                <p className="text-xs font-medium text-gray-600">Delete Mode</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {DELETE_MODES.map((mode) => (
                        <button
                            key={mode.value}
                            type="button"
                            onClick={() => setDeleteMode(mode.value)}
                            className={cn(
                                "h-9 rounded-md border text-sm font-medium transition-colors",
                                deleteMode === mode.value
                                    ? "border-[#0073ea] bg-[#e6f0ff] text-[#0073ea]"
                                    : "border-gray-300 hover:bg-gray-50"
                            )}
                        >
                            {mode.label}
                        </button>
                    ))}
                </div>
            </div>

            {deleteMode === 'month' && (
                <div className="space-y-2">
                    <label htmlFor="delete-month" className="text-xs font-medium text-gray-600">Month</label>
                    <select
                        id="delete-month"
                        className="w-full h-10 rounded-md border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0073ea]"
                        value={effectiveDeleteMonth}
                        onChange={(e) => setSelectedDeleteMonth(e.target.value)}
                        disabled={transactionMonthOptions.length === 0}
                    >
                        {transactionMonthOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label} ({option.count})
                            </option>
                        ))}
                    </select>
                    {transactionMonthOptions.length === 0 && (
                        <p className="text-xs text-gray-500">No transaction months available to delete.</p>
                    )}
                </div>
            )}

            {deleteMode === 'range' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                        <label htmlFor="delete-range-start" className="text-xs font-medium text-gray-600">Start Date</label>
                        <input
                            id="delete-range-start"
                            type="date"
                            className="w-full h-10 rounded-md border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0073ea]"
                            value={deleteRangeStart}
                            onChange={(e) => setDeleteRangeStart(e.target.value)}
                            max={deleteRangeEnd ? minIsoDate(deleteRangeEnd, currentMonthEndISO) : currentMonthEndISO}
                        />
                    </div>
                    <div className="space-y-2">
                        <label htmlFor="delete-range-end" className="text-xs font-medium text-gray-600">End Date</label>
                        <input
                            id="delete-range-end"
                            type="date"
                            className="w-full h-10 rounded-md border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0073ea]"
                            value={deleteRangeEnd}
                            onChange={(e) => setDeleteRangeEnd(e.target.value)}
                            min={deleteRangeStart || undefined}
                            max={currentMonthEndISO}
                        />
                    </div>
                </div>
            )}

            {deleteMode === 'all' ? (
                <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input
                        type="checkbox"
                        checked={includeGoals}
                        onChange={(e) => setIncludeGoals(e.target.checked)}
                        className="h-4 w-4 accent-[#0073ea]"
                    />
                    Also delete goals
                </label>
            ) : (
                <p className="text-xs text-gray-500">Goal deletion is only available in All Data mode.</p>
            )}

            <Button
                variant="danger"
                className="w-full"
                onClick={handleDeleteData}
                disabled={deleting || !currentUser || isDeleteSelectionInvalid}
            >
                {deleting ? 'Deleting…' : deleteActionLabel}
            </Button>
        </div>
    );
}
