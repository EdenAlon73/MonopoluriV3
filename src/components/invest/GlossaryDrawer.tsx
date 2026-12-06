"use client";

import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Lightbulb, Search } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { GLOSSARY_TERMS, GlossaryTerm } from '@/data/invest/glossary';
import { cn } from '@/lib/utils';

interface GlossaryDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    learnedTerms: string[];
    onLearnTerm?: (termId: string) => void;
}

const CATEGORY_TABS: Array<{ id: GlossaryTerm['category'] | 'all'; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'basics', label: 'Basics' },
    { id: 'funds', label: 'Funds & Indices' },
    { id: 'metrics', label: 'Metrics & Risk' },
    { id: 'strategy', label: 'Strategy' },
    { id: 'finland-op', label: 'Finland & OP' },
];

export function GlossaryDrawer({ isOpen, onClose, learnedTerms, onLearnTerm }: GlossaryDrawerProps) {
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState<GlossaryTerm['category'] | 'all'>('all');

    const learnedSet = useMemo(() => new Set(learnedTerms), [learnedTerms]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return GLOSSARY_TERMS.filter((t) => {
            if (category !== 'all' && t.category !== category) return false;
            if (!q) return true;
            return (
                t.en.toLowerCase().includes(q) ||
                t.he.includes(q) ||
                t.simpleDefinition.toLowerCase().includes(q)
            );
        });
    }, [search, category]);

    const pct = Math.round((learnedSet.size / GLOSSARY_TERMS.length) * 100);

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Glossary · מילון"
            maxWidthClass="max-w-2xl"
        >
            <div className="space-y-4">
                {/* Progress bar */}
                <div className="rounded-card bg-brand-50/70 border border-brand-100 p-3.5">
                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                        <span className="flex items-center gap-1.5 text-brand-700">
                            <BookOpen className="w-4 h-4" />
                            Terms learned
                        </span>
                        <span className="font-mono tabular-nums text-brand-700">
                            {learnedSet.size} / {GLOSSARY_TERMS.length} ({pct}%)
                        </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-brand-100 overflow-hidden">
                        <div
                            className="h-full rounded-full bg-brand-500 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                        />
                    </div>
                </div>

                {/* Search + category pills */}
                <div className="space-y-2.5">
                    <div className="relative">
                        <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search English or Hebrew..."
                            className="w-full h-11 rounded-control border border-border bg-surface-subtle pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:bg-white focus:outline-none"
                        />
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-0.5 -mx-1 px-1">
                        {CATEGORY_TABS.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setCategory(tab.id)}
                                className={cn(
                                    'min-h-9 shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50',
                                    category === tab.id
                                        ? 'bg-brand-500 text-white'
                                        : 'bg-surface-inset text-ink-secondary hover:text-ink',
                                )}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Term cards */}
                <div className="space-y-2.5">
                    {filtered.map((term) => {
                        const isLearned = learnedSet.has(term.id);
                        return (
                            <div
                                key={term.id}
                                onClick={() => onLearnTerm?.(term.id)}
                                className={cn(
                                    'rounded-card border p-3.5 transition-colors cursor-pointer',
                                    isLearned
                                        ? 'border-border bg-white hover:border-brand-200'
                                        : 'border-border/80 bg-surface-subtle/60 hover:bg-white',
                                )}
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-sm text-ink">{term.en}</span>
                                        {isLearned && (
                                            <CheckCircle2 className="w-3.5 h-3.5 text-success-600 shrink-0" />
                                        )}
                                    </div>
                                    <Badge variant="brand" dir="rtl" className="text-xs font-bold">
                                        {term.he}
                                    </Badge>
                                </div>
                                <p className="text-xs leading-relaxed text-ink-secondary mb-2">
                                    {term.simpleDefinition}
                                </p>
                                <div className="flex items-start gap-1.5 rounded-control bg-warning-50/70 px-2.5 py-1.5 text-[11.5px] text-ink-secondary">
                                    <Lightbulb className="w-3.5 h-3.5 text-warning-600 shrink-0 mt-0.5" />
                                    <span>{term.analogy}</span>
                                </div>
                            </div>
                        );
                    })}

                    {filtered.length === 0 && (
                        <p className="py-8 text-center text-sm text-ink-secondary">
                            No terms match &ldquo;{search}&rdquo;.
                        </p>
                    )}
                </div>
            </div>
        </Modal>
    );
}
