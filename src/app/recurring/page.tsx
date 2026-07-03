"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton, SkeletonListRow } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils';
import { useRecurringTransactions } from '@/hooks/useRecurringTransactions';
import { RecurringTransaction } from '@/types/recurring';
import { RecurringFormInput, RecurringTransactionModal } from '@/components/modals/RecurringTransactionModal';
import { getCurrentMonthEndIsoDate, toLocalIsoDate } from '@/lib/datePolicy';
import { ownerLabel } from '@/lib/owners';
import { formatSignedEuro } from '@/lib/format';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/contexts/ToastContext';
import { RecurringCardMobile } from '@/components/recurring/RecurringCardMobile';

const tableActionClass = "text-xs px-3 py-2 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 disabled:opacity-50 disabled:pointer-events-none";

export default function RecurringPage() {
    const {
        recurringTransactions,
        loading,
        stats,
        createRecurring,
        updateRecurring,
        pauseRecurring,
        resumeRecurring,
        deleteRecurring,
        syncAllRecurring,
    } = useRecurringTransactions();

    const confirm = useConfirm();
    const { showToast } = useToast();
    const [showModal, setShowModal] = useState(false);
    const [editingRecurring, setEditingRecurring] = useState<RecurringTransaction | null>(null);
    const [saving, setSaving] = useState(false);
    const [pendingId, setPendingId] = useState<string | null>(null);
    const [resumeTarget, setResumeTarget] = useState<RecurringTransaction | null>(null);
    const [resumeDate, setResumeDate] = useState('');
    const today = useMemo(() => toLocalIsoDate(), []);
    const currentMonthEnd = useMemo(() => getCurrentMonthEndIsoDate(), []);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const editId = params.get('edit');
        if (!editId || recurringTransactions.length === 0) return;
        const target = recurringTransactions.find((item) => item.id === editId);
        if (!target) return;
        setEditingRecurring(target);
        setShowModal(true);
    }, [recurringTransactions]);

    const sortedRecurring = useMemo(() => {
        return [...recurringTransactions].sort((a, b) => a.name.localeCompare(b.name));
    }, [recurringTransactions]);

    const runRowAction = async (id: string, action: () => Promise<void>, errorMessage: string) => {
        if (pendingId) return;
        setPendingId(id);
        try {
            await action();
        } catch (error) {
            console.error(error);
            showToast({ variant: 'error', message: errorMessage });
        } finally {
            setPendingId(null);
        }
    };

    const handleEdit = (item: RecurringTransaction) => {
        setEditingRecurring(item);
        setShowModal(true);
    };

    const handlePause = async (item: RecurringTransaction) => {
        const confirmed = await confirm({
            title: 'Pause recurring series',
            message: `Pause "${item.name}" and remove its future generated transactions?`,
            confirmLabel: 'Pause',
        });
        if (!confirmed) return;
        await runRowAction(item.id, () => pauseRecurring(item.id), 'Failed to pause the recurring series.');
    };

    const handleDeleteSeries = async (item: RecurringTransaction) => {
        const confirmed = await confirm({
            title: 'Delete recurring series',
            message: `Delete "${item.name}" and all its generated transactions? This cannot be undone.`,
            confirmLabel: 'Delete series',
            destructive: true,
        });
        if (!confirmed) return;
        await runRowAction(item.id, () => deleteRecurring(item.id), 'Failed to delete the recurring series.');
    };

    const openResume = (item: RecurringTransaction) => {
        setResumeDate(today);
        setResumeTarget(item);
    };

    const handleConfirmResume = async () => {
        if (!resumeTarget) return;
        const target = resumeTarget;
        setResumeTarget(null);
        await runRowAction(target.id, () => resumeRecurring(target.id, resumeDate || today), 'Failed to resume the recurring series.');
    };

    const statItems = [
        { label: 'Total Series', value: stats.total, className: 'text-ink' },
        { label: 'Active', value: stats.active, className: 'text-success-600' },
        { label: 'Paused', value: stats.paused, className: 'text-warning-600' },
        { label: 'Monthly', value: stats.monthly, className: 'text-brand-600' },
    ];

    if (loading) {
        return (
            <div className="space-y-6">
                <h2 className="text-2xl sm:text-3xl font-bold text-ink">Recurring Manager</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {Array.from({ length: 4 }, (_, i) => (
                        <div key={i} className="rounded-card border border-border bg-white p-4 shadow-card space-y-2">
                            <Skeleton className="h-3 w-20" />
                            <Skeleton className="h-6 w-10" />
                        </div>
                    ))}
                </div>
                <div className="space-y-3">
                    {Array.from({ length: 4 }, (_, i) => <SkeletonListRow key={i} />)}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-ink">Recurring Manager</h2>
                    <p className="text-sm text-ink-secondary mt-1">
                        Edit recurring series safely. Main transactions are generated from these entries.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="secondary"
                        loading={saving}
                        onClick={async () => {
                            setSaving(true);
                            try {
                                await syncAllRecurring();
                            } catch (error) {
                                console.error(error);
                                showToast({ variant: 'error', message: 'Failed to sync recurring series.' });
                            } finally {
                                setSaving(false);
                            }
                        }}
                    >
                        {saving ? 'Syncing…' : 'Sync'}
                    </Button>
                    <Button
                        onClick={() => {
                            setEditingRecurring(null);
                            setShowModal(true);
                        }}
                    >
                        New Recurring
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {statItems.map((stat) => (
                    <div key={stat.label} className="rounded-card border border-border bg-white p-4 shadow-card">
                        <p className="text-xs text-ink-secondary">{stat.label}</p>
                        <p className={cn("mt-1 text-xl font-bold tabular-nums", stat.className)}>{stat.value}</p>
                    </div>
                ))}
            </div>

            {sortedRecurring.length === 0 ? (
                <EmptyState
                    icon={RotateCw}
                    title="No recurring entries yet"
                    description="Set up bills and income that repeat — transactions are generated automatically."
                    action={(
                        <Button onClick={() => { setEditingRecurring(null); setShowModal(true); }}>
                            New Recurring
                        </Button>
                    )}
                />
            ) : (
                <>
                    {/* Mobile: cards */}
                    <div className="md:hidden space-y-3">
                        {sortedRecurring.map((item) => (
                            <RecurringCardMobile
                                key={item.id}
                                item={item}
                                pending={pendingId === item.id}
                                onEdit={() => handleEdit(item)}
                                onPause={() => handlePause(item)}
                                onResume={() => openResume(item)}
                                onDelete={() => handleDeleteSeries(item)}
                            />
                        ))}
                    </div>

                    {/* Desktop: table */}
                    <Card className="hidden md:block">
                        <CardContent className="p-0 sm:p-0">
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[980px] text-left text-sm">
                                    <thead className="bg-surface-inset text-ink-secondary text-sm">
                                        <tr>
                                            <th className="p-4 font-medium">Name</th>
                                            <th className="p-4 font-medium">Type</th>
                                            <th className="p-4 font-medium">Start</th>
                                            <th className="p-4 font-medium">End</th>
                                            <th className="p-4 font-medium">Frequency</th>
                                            <th className="p-4 font-medium">Owner</th>
                                            <th className="p-4 font-medium">Status</th>
                                            <th className="p-4 text-right font-medium">Amount</th>
                                            <th className="p-4 text-right font-medium">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/60">
                                        {sortedRecurring.map((item) => (
                                            <tr key={item.id} className="hover:bg-surface-subtle transition-colors">
                                                <td className="p-3 font-medium">{item.name}</td>
                                                <td className="p-3 capitalize">{item.type}</td>
                                                <td className="p-3 whitespace-nowrap">{item.startDate}</td>
                                                <td className="p-3 whitespace-nowrap">{item.endDate ?? '—'}</td>
                                                <td className="p-3 capitalize">{item.frequency.replace('-', ' ')}</td>
                                                <td className="p-3">{ownerLabel(item.ownerId, item.ownerType)}</td>
                                                <td className="p-3">
                                                    <Badge variant={item.status === 'active' ? 'success' : 'warning'} className="rounded-full px-2 py-1">
                                                        {item.status === 'active' ? 'Active' : 'Paused'}
                                                    </Badge>
                                                </td>
                                                <td className={cn("p-3 text-right font-mono font-medium tabular-nums whitespace-nowrap", item.type === 'income' ? 'text-success-600' : 'text-ink')}>
                                                    {formatSignedEuro(item.type, item.amount)}
                                                </td>
                                                <td className="p-3 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-2">
                                                        <button
                                                            className={cn(tableActionClass, "border border-border hover:bg-surface-inset")}
                                                            disabled={pendingId !== null}
                                                            onClick={() => handleEdit(item)}
                                                        >
                                                            Edit
                                                        </button>
                                                        {item.status === 'active' ? (
                                                            <button
                                                                className={cn(tableActionClass, "border border-warning-600/30 text-warning-700 hover:bg-warning-50")}
                                                                disabled={pendingId !== null}
                                                                onClick={() => handlePause(item)}
                                                            >
                                                                {pendingId === item.id ? 'Pausing…' : 'Pause'}
                                                            </button>
                                                        ) : (
                                                            <button
                                                                className={cn(tableActionClass, "border border-success-600/30 text-success-700 hover:bg-success-50")}
                                                                disabled={pendingId !== null}
                                                                onClick={() => openResume(item)}
                                                            >
                                                                {pendingId === item.id ? 'Resuming…' : 'Resume…'}
                                                            </button>
                                                        )}
                                                        <button
                                                            className={cn(tableActionClass, "bg-danger-50 text-danger-600 hover:bg-danger-100")}
                                                            disabled={pendingId !== null}
                                                            onClick={() => handleDeleteSeries(item)}
                                                        >
                                                            {pendingId === item.id ? 'Deleting…' : 'Delete Series'}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                </>
            )}

            {resumeTarget && (
                <Modal
                    isOpen
                    onClose={() => setResumeTarget(null)}
                    title={`Resume "${resumeTarget.name}"`}
                    maxWidthClass="max-w-sm"
                >
                    <div className="space-y-5">
                        <Field
                            label="Resume from"
                            htmlFor="resume-date"
                            hint="Occurrences from this date onward will be generated again."
                        >
                            <Input
                                id="resume-date"
                                type="date"
                                value={resumeDate}
                                max={currentMonthEnd}
                                onChange={(event) => setResumeDate(event.target.value)}
                            />
                        </Field>
                        <div className="flex justify-end gap-2">
                            <Button variant="secondary" onClick={() => setResumeTarget(null)}>Cancel</Button>
                            <Button onClick={handleConfirmResume}>Resume series</Button>
                        </div>
                    </div>
                </Modal>
            )}

            <RecurringTransactionModal
                isOpen={showModal}
                onClose={() => {
                    setShowModal(false);
                    setEditingRecurring(null);
                }}
                initialRecurring={editingRecurring}
                onSave={async (payload: RecurringFormInput, id?: string) => {
                    if (id) {
                        await updateRecurring(id, payload);
                        return;
                    }
                    await createRecurring(payload);
                }}
            />
        </div>
    );
}
