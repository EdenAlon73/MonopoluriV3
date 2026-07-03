"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useUser } from '@/contexts/UserContext';
import { useToast } from '@/contexts/ToastContext';
import { isEdenAccount } from '@/lib/owners';
import { previewLegacyRecurringMigration, RecurringMigrationPreview, runLegacyRecurringMigration } from '@/lib/recurringMigration';

export function RecurringMigrationSection() {
    const { currentUser } = useUser();
    const { showToast } = useToast();
    const [migrationPreview, setMigrationPreview] = useState<RecurringMigrationPreview | null>(null);
    const [migrationPreviewLoading, setMigrationPreviewLoading] = useState(false);
    const [migrationRunning, setMigrationRunning] = useState(false);
    const [migrationConfirmText, setMigrationConfirmText] = useState('');

    const canRunRecurringMigration = isEdenAccount(currentUser?.email);

    const handlePreviewRecurringMigration = async () => {
        setMigrationPreviewLoading(true);
        try {
            const preview = await previewLegacyRecurringMigration();
            setMigrationPreview(preview);
            showToast({
                variant: 'success',
                message: `Preview ready: ${preview.legacyRootSeriesCount} legacy recurring series found.`,
            });
        } catch (error) {
            console.error(error);
            showToast({ variant: 'error', message: 'Failed to preview recurring migration' });
        } finally {
            setMigrationPreviewLoading(false);
        }
    };

    const handleRunRecurringMigration = async () => {
        if (!canRunRecurringMigration) {
            showToast({ variant: 'error', message: 'You are not allowed to run recurring migration.' });
            return;
        }
        if (migrationConfirmText.trim() !== 'MIGRATE RECURRING') {
            showToast({ variant: 'error', message: 'Type MIGRATE RECURRING to confirm migration.' });
            return;
        }

        setMigrationRunning(true);
        try {
            const result = await runLegacyRecurringMigration(currentUser?.id ?? null);
            showToast({
                variant: 'success',
                message: `Migration completed: ${result.createdOrUpdatedSeriesCount} series and ${result.updatedOccurrencesCount} occurrences updated.`,
            });
            setMigrationConfirmText('');
            const preview = await previewLegacyRecurringMigration();
            setMigrationPreview(preview);
        } catch (error) {
            console.error(error);
            showToast({ variant: 'error', message: 'Recurring migration failed.' });
        } finally {
            setMigrationRunning(false);
        }
    };

    return (
        <div className="space-y-3">
            <div>
                <h4 className="text-sm font-semibold text-gray-900">Recurring Migration</h4>
                <p className="text-xs text-gray-500">
                    Convert legacy frequency-based recurring transactions into the new recurring manager format.
                </p>
            </div>

            {!canRunRecurringMigration ? (
                <p className="text-xs text-gray-500">Only an admin account can run this migration.</p>
            ) : (
                <>
                    <Button
                        variant="secondary"
                        className="w-full"
                        onClick={handlePreviewRecurringMigration}
                        disabled={migrationPreviewLoading || migrationRunning}
                    >
                        {migrationPreviewLoading ? 'Generating preview…' : 'Preview migration'}
                    </Button>

                    {migrationPreview && (
                        <div className="rounded-md border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700 space-y-1">
                            <p>Legacy recurring series: {migrationPreview.legacyRootSeriesCount}</p>
                            <p>Legacy occurrences linked to series: {migrationPreview.legacyOccurrenceCount}</p>
                            <p>Existing migrated series: {migrationPreview.existingRecurringSeriesCount}</p>
                            <p>Series that will be created: {migrationPreview.seriesToCreateCount}</p>
                            <p>Occurrences that will be normalized: {migrationPreview.occurrencesToUpdateCount}</p>
                        </div>
                    )}

                    <div className="space-y-2">
                        <label htmlFor="migration-confirm" className="text-xs font-medium text-gray-600">Type MIGRATE RECURRING to confirm</label>
                        <input
                            id="migration-confirm"
                            type="text"
                            value={migrationConfirmText}
                            onChange={(e) => setMigrationConfirmText(e.target.value)}
                            placeholder="MIGRATE RECURRING"
                            className="w-full h-10 rounded-md border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0073ea]"
                        />
                    </div>

                    <Button
                        variant="danger"
                        className="w-full"
                        onClick={handleRunRecurringMigration}
                        disabled={migrationRunning || migrationPreviewLoading}
                    >
                        {migrationRunning ? 'Running migration…' : 'Run recurring migration'}
                    </Button>
                </>
            )}
        </div>
    );
}
