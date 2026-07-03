"use client";

import React, { useMemo, useState } from 'react';
import { Upload } from 'lucide-react';
import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Button } from '@/components/ui/Button';
import { Transaction } from '@/types/transactions';
import { CATEGORIES } from '@/lib/constants';
import { useUser } from '@/contexts/UserContext';
import { useToast } from '@/contexts/ToastContext';
import { parseDelimitedCsv, normalizeHeader, toIsoDate, parseAmount, dateAmountSignature } from '@/lib/csvHelpers';
import { parseOwnerString } from '@/lib/owners';
import { isDateAfterCurrentMonth } from '@/lib/datePolicy';

const MAX_BATCH_OPS = 450;

interface ImportSectionProps {
    transactions: Transaction[];
}

export function ImportSection({ transactions }: ImportSectionProps) {
    const { currentUser } = useUser();
    const { showToast } = useToast();
    const [importing, setImporting] = useState(false);
    const [importFile, setImportFile] = useState<File | null>(null);
    const [skipDuplicateImports, setSkipDuplicateImports] = useState(true);
    const [importInputKey, setImportInputKey] = useState(0);

    const categoriesByName = useMemo(() => {
        const map = new Map<string, { id: string; name: string; type: 'income' | 'expense' }>();
        CATEGORIES.forEach((category) => {
            const normalizedCategory = {
                id: category.id,
                name: category.name,
                type: category.type === 'income' ? 'income' as const : 'expense' as const,
            };
            map.set(category.name.toLowerCase(), normalizedCategory);
            map.set(category.id.toLowerCase(), normalizedCategory);
        });
        return map;
    }, []);

    const handleImportCsv = async () => {
        if (!currentUser) {
            showToast({ variant: 'error', message: 'Please sign in first' });
            return;
        }
        if (!importFile) {
            showToast({ variant: 'error', message: 'Please choose a CSV file first' });
            return;
        }

        setImporting(true);

        try {
            const csvText = await importFile.text();
            const rows = parseDelimitedCsv(csvText, ',');
            if (rows.length < 2) {
                showToast({ variant: 'error', message: 'CSV is empty or missing data rows' });
                return;
            }

            const headerRow = rows[0].map(normalizeHeader);
            const findHeaderIndex = (candidates: string[]) => headerRow.findIndex((header) => candidates.includes(header));

            const dateIdx = findHeaderIndex(['date']);
            const nameIdx = findHeaderIndex(['name', 'description']);
            const categoryIdx = findHeaderIndex(['category', 'catagory', 'catgory']);
            const ownerIdx = findHeaderIndex(['owner']);
            const amountIdx = findHeaderIndex(['amount', 'value']);

            if (dateIdx === -1 || nameIdx === -1 || categoryIdx === -1 || ownerIdx === -1 || amountIdx === -1) {
                showToast({
                    variant: 'error',
                    message: 'CSV must include headers: Date, Name, Category, Owner, Amount',
                });
                return;
            }

            let importedCount = 0;
            let skippedCount = 0;
            let skippedDuplicateCount = 0;
            let skippedFutureCount = 0;
            let batch = writeBatch(db);
            let pendingOps = 0;
            const existingDateAmountSignatures = new Set<string>();

            if (skipDuplicateImports) {
                transactions.forEach((tx) => {
                    if (!tx.date || typeof tx.amount !== 'number') return;
                    existingDateAmountSignatures.add(dateAmountSignature(tx.date, tx.amount));
                });
            }

            for (let i = 1; i < rows.length; i++) {
                const row = rows[i];
                if (!row || row.every((cell) => !cell || !cell.trim())) continue;

                const dateRaw = row[dateIdx]?.trim() ?? '';
                const nameRaw = row[nameIdx]?.trim() ?? '';
                const categoryRaw = row[categoryIdx]?.trim() ?? '';
                const ownerRaw = row[ownerIdx]?.trim() ?? '';
                const amountRaw = row[amountIdx]?.trim() ?? '';

                if (!dateRaw || !nameRaw || !categoryRaw || !ownerRaw || !amountRaw) {
                    skippedCount++;
                    continue;
                }

                const date = toIsoDate(dateRaw);
                const parsedAmount = parseAmount(amountRaw);
                if (!date || !parsedAmount || parsedAmount.amount <= 0) {
                    skippedCount++;
                    continue;
                }
                if (isDateAfterCurrentMonth(date)) {
                    skippedFutureCount++;
                    continue;
                }

                const signature = dateAmountSignature(date, parsedAmount.amount);
                if (skipDuplicateImports && existingDateAmountSignatures.has(signature)) {
                    skippedDuplicateCount++;
                    continue;
                }

                const normalizedCategory = categoryRaw.toLowerCase();
                const matchedCategory = categoriesByName.get(normalizedCategory) ?? null;

                const inferredTypeFromCategory = matchedCategory?.type ?? null;
                const type: 'income' | 'expense' = parsedAmount.typeFromSign
                    ?? inferredTypeFromCategory
                    ?? 'expense';

                const resolvedCategory =
                    CATEGORIES.find((category) => (
                        (category.name.toLowerCase() === normalizedCategory || category.id.toLowerCase() === normalizedCategory)
                        && category.type === type
                    ))
                    ?? CATEGORIES.find((category) => category.id === (type === 'income' ? 'other' : 'misc'))
                    ?? CATEGORIES.find((category) => category.type === type)
                    ?? null;

                if (!resolvedCategory) {
                    skippedCount++;
                    continue;
                }

                const owner = parseOwnerString(ownerRaw);

                const txRef = doc(collection(db, 'transactions'));
                batch.set(txRef, {
                    name: nameRaw,
                    amount: parsedAmount.amount,
                    type,
                    categoryId: resolvedCategory.id,
                    categoryName: resolvedCategory.name,
                    ownerId: owner.ownerId,
                    ownerType: owner.ownerType,
                    date,
                    frequency: 'one-time',
                    hasReceipt: false,
                    createdAt: serverTimestamp(),
                });

                importedCount++;
                pendingOps++;

                if (skipDuplicateImports) {
                    existingDateAmountSignatures.add(signature);
                }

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
                if (skipDuplicateImports && skippedDuplicateCount > 0) {
                    showToast({
                        variant: 'error',
                        message: `No new rows imported. Skipped ${skippedDuplicateCount} duplicate row${skippedDuplicateCount === 1 ? '' : 's'}${skippedCount > 0 ? `, ${skippedCount} invalid row${skippedCount === 1 ? '' : 's'}` : ''}${skippedFutureCount > 0 ? `, and ${skippedFutureCount} future row${skippedFutureCount === 1 ? '' : 's'}` : ''}.`,
                    });
                } else if (skippedFutureCount > 0) {
                    showToast({
                        variant: 'error',
                        message: `No new rows imported. Skipped ${skippedFutureCount} future row${skippedFutureCount === 1 ? '' : 's'} after the current month.`,
                    });
                } else {
                    showToast({ variant: 'error', message: 'No valid rows to import from this CSV' });
                }
                return;
            }

            const summaryParts = [`Imported ${importedCount} row${importedCount === 1 ? '' : 's'}.`];
            if (skipDuplicateImports && skippedDuplicateCount > 0) {
                summaryParts.push(`Skipped ${skippedDuplicateCount} duplicate row${skippedDuplicateCount === 1 ? '' : 's'}.`);
            }
            if (skippedCount > 0) {
                summaryParts.push(`Skipped ${skippedCount} invalid row${skippedCount === 1 ? '' : 's'}.`);
            }
            if (skippedFutureCount > 0) {
                summaryParts.push(`Skipped ${skippedFutureCount} future row${skippedFutureCount === 1 ? '' : 's'} after the current month.`);
            }

            showToast({
                variant: 'success',
                message: summaryParts.join(' '),
            });
            setImportFile(null);
            setImportInputKey((prev) => prev + 1);
        } catch (error) {
            console.error(error);
            showToast({ variant: 'error', message: 'Failed to import CSV file' });
        } finally {
            setImporting(false);
        }
    };

    return (
        <div className="space-y-3">
            <div>
                <h4 className="text-sm font-semibold text-ink">Import</h4>
                <p className="text-xs text-ink-secondary">Upload CSV with columns: Date, Name, Category, Owner, Amount.</p>
            </div>
            <input
                key={importInputKey}
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
                aria-label="Choose CSV file to import"
                className="w-full text-sm text-ink-secondary rounded-control border border-border bg-white p-2 file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-brand-600 file:text-sm file:font-medium"
            />
            <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
                <input
                    type="checkbox"
                    checked={skipDuplicateImports}
                    onChange={(e) => setSkipDuplicateImports(e.target.checked)}
                    className="h-4 w-4 accent-brand-500"
                />
                Skip existing entries (same date and amount)
            </label>
            <Button
                variant="secondary"
                className="w-full"
                onClick={handleImportCsv}
                loading={importing}
                disabled={!importFile}
            >
                {!importing && <Upload size={16} className="mr-2" />}
                {importing ? 'Importing…' : 'Import CSV'}
            </Button>
        </div>
    );
}
