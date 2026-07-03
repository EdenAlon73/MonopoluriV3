"use client";

import React, { useState } from 'react';
import { Upload } from 'lucide-react';
import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Button } from '@/components/ui/Button';
import { Transaction } from '@/types/transactions';
import { CATEGORIES } from '@/lib/constants';
import { useUser } from '@/contexts/UserContext';
import { useToast } from '@/contexts/ToastContext';
import { parseBankCsv, isBankCsv, BankRow } from '@/lib/bankCsvImport';
import { BankImportPreviewModal } from '@/components/modals/BankImportPreviewModal';
import { isDateAfterCurrentMonth, isVisibleTransactionDate } from '@/lib/datePolicy';

const MAX_BATCH_OPS = 450;

interface BankImportSectionProps {
    transactions: Transaction[];
}

export function BankImportSection({ transactions }: BankImportSectionProps) {
    const { currentUser } = useUser();
    const { showToast } = useToast();
    const [bankImportFile, setBankImportFile] = useState<File | null>(null);
    const [bankImportPreview, setBankImportPreview] = useState<{ rows: BankRow[]; existingTransactions: Transaction[]; skippedInvalid: number; skippedFuture: number } | null>(null);
    const [bankImporting, setBankImporting] = useState(false);
    const [bankImportInputKey, setBankImportInputKey] = useState(0);
    const [openingBankPreview, setOpeningBankPreview] = useState(false);

    const handleOpenBankPreview = async () => {
        if (!currentUser) {
            showToast({ variant: 'error', message: 'Please sign in first' });
            return;
        }
        if (!bankImportFile) {
            showToast({ variant: 'error', message: 'Please choose a bank CSV file first' });
            return;
        }

        setOpeningBankPreview(true);
        try {
            const text = await bankImportFile.text();
            if (!isBankCsv(text)) {
                showToast({
                    variant: 'error',
                    message: "This doesn't look like a bank export. Use the regular Import button for Monopoluri CSVs.",
                });
                return;
            }

            const { rows, skippedInvalid } = parseBankCsv(text);
            const visibleRows = rows.filter((row) => isVisibleTransactionDate(row.date));
            const skippedFuture = rows.length - visibleRows.length;
            if (visibleRows.length === 0) {
                showToast({
                    variant: 'error',
                    message: skippedFuture > 0
                        ? `No importable rows found. Skipped ${skippedFuture} future row${skippedFuture === 1 ? '' : 's'} after the current month.`
                        : 'No rows found in bank CSV',
                });
                return;
            }

            setBankImportPreview({ rows: visibleRows, existingTransactions: transactions, skippedInvalid, skippedFuture });
        } catch (error) {
            console.error(error);
            showToast({ variant: 'error', message: 'Failed to read bank CSV file' });
        } finally {
            setOpeningBankPreview(false);
        }
    };

    const handleConfirmBankImport = async (rowsToImport: BankRow[]) => {
        if (!currentUser) {
            showToast({ variant: 'error', message: 'Please sign in first' });
            return;
        }
        if (rowsToImport.length === 0) {
            showToast({ variant: 'error', message: 'No rows selected to import' });
            return;
        }

        setBankImporting(true);
        try {
            let batch = writeBatch(db);
            let pendingOps = 0;
            let importedCount = 0;
            let skippedFutureCount = bankImportPreview?.skippedFuture ?? 0;

            for (const row of rowsToImport) {
                if (isDateAfterCurrentMonth(row.date)) {
                    skippedFutureCount++;
                    continue;
                }
                const category = CATEGORIES.find((c) => c.id === row.categoryId);
                if (!category) continue;

                const txRef = doc(collection(db, 'transactions'));
                batch.set(txRef, {
                    name: row.name,
                    amount: row.amount,
                    type: row.type,
                    categoryId: category.id,
                    categoryName: category.name,
                    ownerId: 'shared',
                    ownerType: 'shared',
                    date: row.date,
                    frequency: 'one-time',
                    hasReceipt: false,
                    createdAt: serverTimestamp(),
                });

                importedCount++;
                pendingOps++;

                if (pendingOps >= MAX_BATCH_OPS) {
                    await batch.commit();
                    batch = writeBatch(db);
                    pendingOps = 0;
                }
            }

            if (pendingOps > 0) {
                await batch.commit();
            }

            if (importedCount === 0) {
                showToast({ variant: 'error', message: 'No rows imported' });
                return;
            }

            showToast({
                variant: 'success',
                message: `Imported ${importedCount} row${importedCount === 1 ? '' : 's'} from bank CSV.${skippedFutureCount > 0 ? ` Skipped ${skippedFutureCount} future row${skippedFutureCount === 1 ? '' : 's'} after the current month.` : ''}`,
            });
            setBankImportPreview(null);
            setBankImportFile(null);
            setBankImportInputKey((prev) => prev + 1);
        } catch (error) {
            console.error(error);
            showToast({ variant: 'error', message: 'Failed to import bank CSV' });
        } finally {
            setBankImporting(false);
        }
    };

    return (
        <div className="space-y-3">
            <div>
                <h4 className="text-sm font-semibold text-ink">Import from bank</h4>
                <p className="text-xs text-ink-secondary">
                    Upload the CSV straight from your bank app — categories and type are inferred automatically. All rows import as <strong>Shared</strong>.
                </p>
            </div>
            <input
                key={bankImportInputKey}
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => setBankImportFile(e.target.files?.[0] ?? null)}
                aria-label="Choose bank CSV file to review"
                className="w-full text-sm text-ink-secondary rounded-control border border-border bg-white p-2 file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-brand-600 file:text-sm file:font-medium"
            />
            <Button
                variant="secondary"
                className="w-full"
                onClick={handleOpenBankPreview}
                loading={openingBankPreview}
                disabled={!bankImportFile}
            >
                {!openingBankPreview && <Upload size={16} className="mr-2" />}
                {openingBankPreview ? 'Parsing…' : 'Review bank CSV'}
            </Button>

            {bankImportPreview && (
                <BankImportPreviewModal
                    isOpen={true}
                    onClose={() => {
                        if (!bankImporting) setBankImportPreview(null);
                    }}
                    rows={bankImportPreview.rows}
                    existingTransactions={bankImportPreview.existingTransactions}
                    skippedInvalid={bankImportPreview.skippedInvalid}
                    skippedFuture={bankImportPreview.skippedFuture}
                    importing={bankImporting}
                    onConfirm={handleConfirmBankImport}
                />
            )}
        </div>
    );
}
