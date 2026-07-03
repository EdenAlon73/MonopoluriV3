"use client";

import React, { createContext, useCallback, useContext, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

export type ConfirmOptions = {
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    destructive?: boolean;
};

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | undefined>(undefined);

// Promise-based confirm dialog: `const ok = await confirm({ ... })` is a
// drop-in replacement for window.confirm.
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
    const [request, setRequest] = useState<{ options: ConfirmOptions; resolve: (value: boolean) => void } | null>(null);

    const confirm = useCallback<ConfirmFn>((options) => {
        return new Promise<boolean>((resolve) => setRequest({ options, resolve }));
    }, []);

    const settle = (value: boolean) => {
        request?.resolve(value);
        setRequest(null);
    };

    return (
        <ConfirmContext.Provider value={confirm}>
            {children}
            {request && (
                <Modal isOpen onClose={() => settle(false)} title={request.options.title} maxWidthClass="max-w-sm">
                    <div className="space-y-5">
                        <p className="text-sm text-gray-600">{request.options.message}</p>
                        <div className="flex justify-end gap-2">
                            <Button variant="secondary" onClick={() => settle(false)}>
                                {request.options.cancelLabel ?? 'Cancel'}
                            </Button>
                            <Button variant={request.options.destructive ? 'danger' : 'primary'} onClick={() => settle(true)} autoFocus>
                                {request.options.confirmLabel ?? 'Confirm'}
                            </Button>
                        </div>
                    </div>
                </Modal>
            )}
        </ConfirmContext.Provider>
    );
}

export function useConfirm(): ConfirmFn {
    const context = useContext(ConfirmContext);
    if (!context) throw new Error('useConfirm must be used within a ConfirmProvider');
    return context;
}
