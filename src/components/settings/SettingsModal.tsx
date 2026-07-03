"use client";

import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { Transaction } from '@/types/transactions';
import { ExportSection } from '@/components/settings/ExportSection';
import { ImportSection } from '@/components/settings/ImportSection';
import { BankImportSection } from '@/components/settings/BankImportSection';
import { RecurringMigrationSection } from '@/components/settings/RecurringMigrationSection';
import { DangerZoneSection } from '@/components/settings/DangerZoneSection';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    transactions: Transaction[];
    transactionsLoading: boolean;
}

// Sections mount fresh on every open (the panel modal unmounts its children
// when closed), so per-open defaults are plain mount-time state.
export function SettingsModal({ isOpen, onClose, transactions, transactionsLoading }: SettingsModalProps) {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Settings">
            <div className="space-y-6">
                <ExportSection transactions={transactions} loading={transactionsLoading} />
                <div className="border-t pt-4">
                    <ImportSection transactions={transactions} />
                </div>
                <div className="border-t pt-4">
                    <BankImportSection transactions={transactions} />
                </div>
                <div className="border-t pt-4">
                    <RecurringMigrationSection />
                </div>
                <div className="border-t pt-4">
                    <DangerZoneSection transactions={transactions} />
                </div>
            </div>
        </Modal>
    );
}
