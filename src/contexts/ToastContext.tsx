"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export type ToastInput = { variant: 'success' | 'error'; message: string };

const ToastContext = createContext<{ showToast: (toast: ToastInput) => void } | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toast, setToast] = useState<ToastInput | null>(null);

    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(null), 4000);
        return () => clearTimeout(timer);
    }, [toast]);

    const showToast = useCallback((next: ToastInput) => setToast(next), []);

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}
            {toast && (
                // bottom-24 on mobile keeps the toast clear of the dock nav
                <div className="fixed bottom-24 sm:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-[200] space-y-3 sm:w-[400px] animate-in fade-in slide-in-from-bottom-4 duration-300 motion-reduce:animate-none" aria-live="polite">
                    <Alert
                        variant={toast.variant === 'success' ? 'success' : 'error'}
                        isNotification
                        size="lg"
                        layout="row"
                        icon={toast.variant === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
                        action={
                            <button onClick={() => setToast(null)} className="text-gray-500 hover:text-gray-800" aria-label="Dismiss notification">
                                <X size={16} />
                            </button>
                        }
                    >
                        <div>
                            <AlertTitle className="mb-1">{toast.variant === 'success' ? 'Done' : 'Something went wrong'}</AlertTitle>
                            <AlertDescription>{toast.message}</AlertDescription>
                        </div>
                    </Alert>
                </div>
            )}
        </ToastContext.Provider>
    );
}

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) throw new Error('useToast must be used within a ToastProvider');
    return context;
}
