"use client";

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Lightbulb, X } from 'lucide-react';
import { GLOSSARY_MAP } from '@/data/invest/glossary';
import { cn } from '@/lib/utils';

interface FinanceTermProps {
    id: string;
    /** Optional override text shown inline (defaults to English term name) */
    children?: React.ReactNode;
    /** Show compact inline Hebrew hint beside the English term */
    showInlineHebrew?: boolean;
    /** Subtle chip style vs inline dotted underline */
    variant?: 'inline' | 'chip';
    onLearnTerm?: (termId: string) => void;
    className?: string;
}

export function FinanceTerm({
    id,
    children,
    showInlineHebrew = false,
    variant = 'inline',
    onLearnTerm,
    className,
}: FinanceTermProps) {
    const term = GLOSSARY_MAP[id];
    const [open, setOpen] = useState(false);
    const [coords, setCoords] = useState<{ top: number; left: number; placement: 'top' | 'bottom' }>({
        top: 0,
        left: 0,
        placement: 'bottom',
    });
    const triggerRef = useRef<HTMLButtonElement>(null);
    const popoverRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const handleOutside = (e: MouseEvent | TouchEvent) => {
            const target = e.target as Node;
            if (
                popoverRef.current?.contains(target) ||
                triggerRef.current?.contains(target)
            ) {
                return;
            }
            setOpen(false);
        };
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('touchstart', handleOutside);
        window.addEventListener('keydown', handleKey);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('touchstart', handleOutside);
            window.removeEventListener('keydown', handleKey);
        };
    }, [open]);

    if (!term) {
        return <span className={className}>{children ?? id}</span>;
    }

    const handleToggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!open && triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            const popoverWidth = Math.min(316, window.innerWidth - 24);
            const spaceBelow = window.innerHeight - rect.bottom;
            const placement = spaceBelow < 240 && rect.top > 240 ? 'top' : 'bottom';
            const left = Math.max(
                12,
                Math.min(rect.left + rect.width / 2 - popoverWidth / 2, window.innerWidth - popoverWidth - 12),
            );
            const top = placement === 'bottom' ? rect.bottom + 8 : rect.top - 8;
            setCoords({ top, left, placement });
            onLearnTerm?.(term.id);
        }
        setOpen((prev) => !prev);
    };

    return (
        <>
            <button
                ref={triggerRef}
                type="button"
                onClick={handleToggle}
                aria-expanded={open}
                className={cn(
                    variant === 'chip'
                        ? 'inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50/80 px-2.5 py-0.5 text-xs font-semibold text-brand-700 hover:bg-brand-100/80 transition-colors cursor-pointer align-baseline'
                        : 'inline items-baseline font-semibold text-brand-700 underline decoration-brand-400/70 decoration-dotted underline-offset-4 hover:text-brand-600 hover:decoration-brand-600 transition-colors cursor-pointer',
                    className,
                )}
            >
                <span>{children ?? term.en}</span>
                {showInlineHebrew && (
                    <span dir="rtl" className="text-[11px] font-medium text-brand-600/90">
                        ({term.he})
                    </span>
                )}
            </button>

            {open && typeof document !== 'undefined' &&
                createPortal(
                    <div
                        ref={popoverRef}
                        role="dialog"
                        aria-label={`${term.en} definition`}
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            position: 'fixed',
                            left: coords.left,
                            top: coords.top,
                            transform: coords.placement === 'top' ? 'translateY(-100%)' : undefined,
                            width: 'min(316px, calc(100vw - 24px))',
                            zIndex: 90,
                        }}
                        className="rounded-card border border-border-strong bg-white p-4 shadow-overlay animate-in fade-in zoom-in-95 duration-150"
                    >
                        <div className="flex items-start justify-between gap-2 mb-2.5">
                            <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-600">
                                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                                    <span className="truncate">{term.en}</span>
                                </div>
                                <div
                                    dir="rtl"
                                    className="mt-1 inline-block rounded-md bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700"
                                >
                                    {term.he}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-surface-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 transition-colors cursor-pointer"
                                aria-label="Close definition"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <p className="text-xs leading-relaxed text-ink mb-2.5">
                            {term.simpleDefinition}
                        </p>

                        <div className="rounded-control bg-warning-50/80 border border-warning-600/15 px-2.5 py-2 flex items-start gap-2">
                            <Lightbulb className="w-3.5 h-3.5 text-warning-600 shrink-0 mt-0.5" />
                            <p className="text-[11.5px] leading-snug text-ink-secondary">
                                {term.analogy}
                            </p>
                        </div>
                    </div>,
                    document.body,
                )}
        </>
    );
}
