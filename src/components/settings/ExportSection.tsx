"use client";

import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Transaction } from '@/types/transactions';
import { useUser } from '@/contexts/UserContext';
import { useToast } from '@/contexts/ToastContext';
import { escapeCsvValue } from '@/lib/csvHelpers';
import { ownerLabel } from '@/lib/owners';
import { formatSignedEuro } from '@/lib/format';
import { getCreatedAtSeconds } from '@/lib/transactionHelpers';
import { useClampedDateRange } from '@/hooks/useClampedDateRange';
import {
    buildVisibleMonthOptions,
    getCurrentMonthEndIsoDate,
    getCurrentMonthStartIsoDate,
    isVisibleTransactionDate,
    minIsoDate,
    toLocalIsoDate,
} from '@/lib/datePolicy';

type ExportMode = 'month' | 'range';

interface ExportSectionProps {
    transactions: Transaction[];
    loading: boolean;
}

export function ExportSection({ transactions, loading }: ExportSectionProps) {
    const { currentUser } = useUser();
    const { showToast } = useToast();
    const [exportMode, setExportMode] = useState<ExportMode>('month');
    const [selectedExportMonth, setSelectedExportMonth] = useState('');

    // The section mounts fresh each time the settings modal opens, so these
    // mount-time defaults are the "seed on open" behavior.
    const todayISO = useMemo(() => toLocalIsoDate(), []);
    const currentMonthEndISO = useMemo(() => getCurrentMonthEndIsoDate(), []);
    const defaultStartISO = useMemo(() => getCurrentMonthStartIsoDate(), []);
    const {
        start: rangeStartDate,
        end: rangeEndDate,
        setStart: setRangeStartDate,
        setEnd: setRangeEndDate,
    } = useClampedDateRange(defaultStartISO, todayISO, currentMonthEndISO);

    const exportableTransactions = useMemo(() => {
        return transactions.filter((tx) => Boolean(tx.date) && isVisibleTransactionDate(tx.date));
    }, [transactions]);

    const exportMonthOptions = useMemo(() => {
        return buildVisibleMonthOptions(exportableTransactions.map((tx) => tx.date));
    }, [exportableTransactions]);

    // Derived, not synced: falls back to the newest month while options load
    // or if the stored selection disappears.
    const effectiveExportMonth = exportMonthOptions.some((month) => month.value === selectedExportMonth)
        ? selectedExportMonth
        : (exportMonthOptions[0]?.value ?? '');

    const exportRows = useMemo(() => {
        let filtered = exportableTransactions;

        if (exportMode === 'month') {
            if (!effectiveExportMonth) return [];
            filtered = filtered.filter((tx) => tx.date.startsWith(`${effectiveExportMonth}-`));
        } else {
            if (!rangeStartDate || !rangeEndDate) return [];
            filtered = filtered.filter((tx) => tx.date >= rangeStartDate && tx.date <= rangeEndDate && isVisibleTransactionDate(tx.date));
        }

        return [...filtered].sort((a, b) => {
            if (a.date !== b.date) return a.date.localeCompare(b.date);
            return getCreatedAtSeconds(a.createdAt) - getCreatedAtSeconds(b.createdAt);
        });
    }, [exportableTransactions, exportMode, effectiveExportMonth, rangeStartDate, rangeEndDate]);

    const handleExportCsv = () => {
        if (!currentUser) {
            showToast({ variant: 'error', message: 'Please sign in first' });
            return;
        }
        if (exportRows.length === 0) {
            showToast({ variant: 'error', message: 'No data found for this export selection' });
            return;
        }

        const headers = ['Date', 'Name', 'Category', 'Owner', 'Amount'];
        const rows = exportRows.map((tx) => [
            tx.date,
            tx.name,
            tx.categoryName || tx.categoryId || 'Uncategorized',
            ownerLabel(tx.ownerId, tx.ownerType),
            formatSignedEuro(tx.type, tx.amount),
        ]);

        const csv = [headers, ...rows]
            .map((row) => row.map((cell) => escapeCsvValue(cell)).join(','))
            .join('\n');

        const rangeLabel = exportMode === 'month'
            ? effectiveExportMonth
            : `${rangeStartDate}_to_${rangeEndDate}`;
        const fileName = `monopoluri-transactions-${rangeLabel || 'export'}.csv`;

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        showToast({ variant: 'success', message: `Exported ${exportRows.length} row${exportRows.length === 1 ? '' : 's'} to CSV` });
    };

    return (
        <div className="space-y-3">
            <div>
                <h4 className="text-sm font-semibold text-ink">Export</h4>
                <p className="text-xs text-ink-secondary">Download a CSV with Date, Name, Category, Owner, and Amount.</p>
            </div>

            <SegmentedControl
                aria-label="Export range type"
                options={[
                    { value: 'month', label: 'Month' },
                    { value: 'range', label: 'Date Range' },
                ]}
                value={exportMode}
                onChange={setExportMode}
            />

            {loading ? (
                <div className="text-sm text-ink-secondary">Loading data…</div>
            ) : exportMode === 'month' ? (
                <Field label="Month" htmlFor="export-month">
                    <Select
                        id="export-month"
                        value={effectiveExportMonth}
                        onChange={(e) => setSelectedExportMonth(e.target.value)}
                        disabled={exportMonthOptions.length === 0}
                    >
                        {exportMonthOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label} ({option.count})
                            </option>
                        ))}
                    </Select>
                </Field>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Start Date" htmlFor="export-range-start">
                        <Input
                            id="export-range-start"
                            type="date"
                            value={rangeStartDate}
                            onChange={(e) => setRangeStartDate(e.target.value)}
                            max={rangeEndDate ? minIsoDate(rangeEndDate, currentMonthEndISO) : currentMonthEndISO}
                        />
                    </Field>
                    <Field label="End Date" htmlFor="export-range-end">
                        <Input
                            id="export-range-end"
                            type="date"
                            value={rangeEndDate}
                            onChange={(e) => setRangeEndDate(e.target.value)}
                            min={rangeStartDate || undefined}
                            max={currentMonthEndISO}
                        />
                    </Field>
                </div>
            )}

            <Button
                variant="primary"
                className="w-full"
                onClick={handleExportCsv}
                disabled={loading || (exportMode === 'month' ? !effectiveExportMonth : !rangeStartDate || !rangeEndDate)}
            >
                <Download size={16} className="mr-2" />
                Export CSV
            </Button>
        </div>
    );
}
