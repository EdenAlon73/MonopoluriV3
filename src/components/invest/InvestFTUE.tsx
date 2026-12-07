"use client";

import React, { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import confetti from 'canvas-confetti';
import {
    ArrowLeft,
    ArrowRight,
    BookOpen,
    CheckCircle2,
    Lightbulb,
    Sparkles,
    X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { PRACTICE_FTUE_SCENARIO } from '@/data/invest/scenarios';
import { USER_PROFILES } from '@/lib/owners';
import { InvestPlayerId } from '@/types/invest';
import { RiskDots } from './MarketView';
import { cn } from '@/lib/utils';

export type InvestTabId = 'today' | 'portfolio' | 'market';

interface InvestFTUEProps {
    isOpen: boolean;
    myPlayerId: InvestPlayerId;
    partnerPlayerId: InvestPlayerId;
    onClose: () => void;
    onComplete: () => void;
    onSwitchTab: (tab: InvestTabId) => void;
}

interface FtueStep {
    id: string;
    tab: InvestTabId;
    targetAttr?: string;
    title: string;
    hebrewTerm?: { en: string; he: string };
    body: string;
    analogy?: string;
    isPractice?: boolean;
}

function buildFtueSteps(myName: string, partnerName: string): FtueStep[] {
    return [
        {
            id: 'welcome',
            tab: 'today',
            title: 'Welcome to Invest',
            hebrewTerm: { en: 'Investing', he: 'השקעות' },
            body: `You and ${partnerName} start with €5,000 in virtual cash, plus a +€500 monthly payday every 3 turns. Every day replays ~1.5 weeks of real 10-year OP Bank market history.`,
            analogy: 'A flight simulator for your money: test calm skies and storms with zero real euros at risk.',
        },
        {
            id: 'competition',
            tab: 'today',
            targetAttr: 'competition-banner',
            title: `${myName} vs. ${partnerName}`,
            hebrewTerm: { en: 'Daily Streak', he: 'רצף יומי' },
            body: `Track who leads, your daily streak, and whether ${partnerName} played today. Picks stay hidden until both of you lock in.`,
        },
        {
            id: 'portfolio-hero',
            tab: 'portfolio',
            targetAttr: 'portfolio-hero',
            title: 'Your Portfolio',
            hebrewTerm: { en: 'Portfolio', he: 'תיק השקעות' },
            body: 'Your balance has two parts: Available Cash (מזומן) ready to invest, and Invested Assets (השקעות) in the market. The badge shows your Total Return.',
            analogy: 'A backpack with two pockets: spending cash in front, planted seeds in back.',
        },
        {
            id: 'portfolio-chart',
            tab: 'portfolio',
            targetAttr: 'portfolio-chart',
            title: 'Growth vs. the S&P 500',
            hebrewTerm: { en: 'Total Return & Benchmark', he: 'תשואה ומדד ייחוס' },
            body: `Compare your portfolio against ${partnerName} and a €5,000 S&P 500 index fund. Green means up, red means down. Short zig-zags are normal.`,
            analogy: 'Daily prices bounce like a yo-yo held by someone riding up an escalator. Watch the escalator.',
        },
        {
            id: 'market-pulse',
            tab: 'market',
            targetAttr: 'market-pulse',
            title: 'Market & Risk Scale',
            hebrewTerm: { en: 'Volatility', he: 'תנודתיות' },
            body: 'Check the quick market snapshot here. Tap any OP fund or stock to see its chart and Risk 1–5 meter (1 = calm cash, 5 = sharp swings). Free trading opens on Day 30.',
        },
        {
            id: 'practice',
            tab: 'today',
            title: 'Practice Move (Day 0)',
            hebrewTerm: { en: 'Risk vs. Reward', he: 'סיכון מול תשואה' },
            body: PRACTICE_FTUE_SCENARIO.brief,
            isPractice: true,
        },
        {
            id: 'glossary',
            tab: 'today',
            targetAttr: 'glossary-btn',
            title: 'English + Hebrew Terms',
            hebrewTerm: { en: 'Index Fund', he: 'קרן מחקה מדד' },
            body: 'Tap any underlined word or blue chip to see its Hebrew translation and plain explanation. Glossary tracks every term you open.',
        },
    ];
}

export function InvestFTUE({
    isOpen,
    myPlayerId,
    partnerPlayerId,
    onClose,
    onComplete,
    onSwitchTab,
}: InvestFTUEProps) {
    const [stepIdx, setStepIdx] = useState(0);
    const [rect, setRect] = useState<DOMRect | null>(null);
    const [practicePickId, setPracticePickId] = useState<string | null>(null);
    const mounted = useSyncExternalStore(
        () => () => {},
        () => true,
        () => false,
    );

    const myName = USER_PROFILES[myPlayerId].name;
    const partnerName = USER_PROFILES[partnerPlayerId].name;
    const steps = useMemo(() => buildFtueSteps(myName, partnerName), [myName, partnerName]);
    const step = steps[stepIdx];

    const measureTarget = useCallback(() => {
        if (!isOpen || !step?.targetAttr) {
            setRect(null);
            return;
        }
        const el = document.querySelector<HTMLElement>(`[data-ftue-target="${step.targetAttr}"]`);
        if (!el) {
            setRect(null);
            return;
        }
        const r = el.getBoundingClientRect();
        setRect(r);
    }, [isOpen, step]);

    // Switch tab & scroll spotlight element into view cleanly when step changes
    useEffect(() => {
        if (!isOpen || !step) return;
        onSwitchTab(step.tab);

        const timer = window.setTimeout(() => {
            if (step.targetAttr) {
                const el = document.querySelector<HTMLElement>(`[data-ftue-target="${step.targetAttr}"]`);
                if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }
            window.setTimeout(measureTarget, 220);
        }, 80);

        window.addEventListener('resize', measureTarget);
        window.addEventListener('scroll', measureTarget, true);
        return () => {
            window.clearTimeout(timer);
            window.removeEventListener('resize', measureTarget);
            window.removeEventListener('scroll', measureTarget, true);
        };
    }, [isOpen, step, onSwitchTab, measureTarget]);

    const handleSkip = useCallback(() => {
        onComplete();
        onClose();
        setStepIdx(0);
        setPracticePickId(null);
    }, [onClose, onComplete]);

    useEffect(() => {
        if (!isOpen) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') handleSkip();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [handleSkip, isOpen]);

    if (!isOpen || !mounted) return null;

    const handleNext = () => {
        if (stepIdx < steps.length - 1) {
            setStepIdx((i) => i + 1);
        } else {
            confetti({ particleCount: 70, spread: 70, origin: { y: 0.65 } });
            onComplete();
            onSwitchTab('today');
            setStepIdx(0);
            setPracticePickId(null);
        }
    };

    const practicePicked = PRACTICE_FTUE_SCENARIO.choices.find((c) => c.id === practicePickId) ?? null;

    // Decide card position so it doesn't cover the illuminated target
    const placeCardAtTop = Boolean(rect && rect.top > window.innerHeight * 0.48);

    return createPortal(
        <div
            className="fixed inset-0 z-[100] flex flex-col justify-between pointer-events-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Investments Guided Tour"
        >
            {/* Dimmed backdrop — either full screen or spotlight cutout ring */}
            {rect ? (
                <div
                    style={{
                        position: 'fixed',
                        top: Math.max(8, rect.top - 8),
                        left: Math.max(8, rect.left - 8),
                        width: Math.min(window.innerWidth - 16, rect.width + 16),
                        height: rect.height + 16,
                        borderRadius: 18,
                        boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.72)',
                        pointerEvents: 'none',
                        transition: 'all 0.28s ease',
                    }}
                    className="ring-2 ring-brand-400/90"
                />
            ) : (
                <div className="fixed inset-0 bg-slate-950/72 backdrop-blur-[2px] transition-opacity" />
            )}

            {/* Floating Layman Dialogue Card */}
            <div
                className={cn(
                    'fixed inset-x-0 z-[105] px-4 flex justify-center pointer-events-none',
                    !rect
                        ? 'inset-y-0 items-center'
                        : placeCardAtTop
                          ? 'top-5'
                          : 'bottom-[max(1.25rem,env(safe-area-inset-bottom))]',
                )}
            >
                <div className="pointer-events-auto w-full max-w-md max-h-[82vh] overflow-y-auto rounded-2xl border border-border bg-white p-5 sm:p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
                    {/* Header row */}
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <span className="inline-flex h-6 items-center rounded-full bg-brand-50 px-2.5 text-xs font-bold text-brand-700">
                                Step {stepIdx + 1} of {steps.length}
                            </span>
                            {step.hebrewTerm && (
                                <Badge variant="brand" dir="rtl" className="text-xs">
                                    {step.hebrewTerm.he}
                                </Badge>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={handleSkip}
                            className="inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-ink-secondary hover:bg-surface-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 transition-colors cursor-pointer"
                        >
                            Skip
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>

                    {/* Title & Short Layman Explanation */}
                    <div>
                        <h3 className="text-base sm:text-lg font-bold text-ink leading-snug">
                            {step.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                            {step.body}
                        </p>
                    </div>

                    {/* Everyday Analogy Callout */}
                    {step.analogy && (
                        <div className="rounded-control bg-warning-50/85 border border-warning-600/20 px-3 py-2.5 flex items-start gap-2">
                            <Lightbulb className="w-4 h-4 text-warning-600 shrink-0 mt-0.5" />
                            <p className="text-xs leading-relaxed text-ink">
                                {step.analogy}
                            </p>
                        </div>
                    )}

                    {/* Step 6: Interactive Day 0 Practice Choice! */}
                    {step.isPractice && (
                        <div className="space-y-2 pt-1">
                            {PRACTICE_FTUE_SCENARIO.choices.map((c) => {
                                const picked = practicePickId === c.id;
                                return (
                                    <button
                                        key={c.id}
                                        type="button"
                                        onClick={() => setPracticePickId(c.id)}
                                        className={cn(
                                            'w-full rounded-card border p-3 text-left transition-all cursor-pointer',
                                            picked
                                                ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-500/20'
                                                : 'border-border bg-surface-subtle/50 hover:bg-white hover:border-border-strong',
                                        )}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs sm:text-sm font-bold text-ink">{c.label}</span>
                                            {picked && <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" />}
                                        </div>
                                        <p className="mt-0.5 text-xs text-ink-secondary">{c.description}</p>
                                        <div className="mt-1.5 text-[11px] text-ink-secondary">
                                            <RiskDots level={c.riskLevel} />
                                        </div>
                                    </button>
                                );
                            })}

                            {practicePicked && (
                                <div className="rounded-card border border-brand-200 bg-brand-50/70 p-3 space-y-1.5 animate-in fade-in duration-150">
                                    <div className="flex items-center justify-between text-xs font-bold">
                                        <span className="text-brand-700">{practicePicked.outcomeTitle}</span>
                                        <span
                                            className={cn(
                                                'font-mono',
                                                practicePicked.simulatedPct > 0
                                                    ? 'text-income'
                                                    : practicePicked.simulatedPct < 0
                                                      ? 'text-expense'
                                                      : 'text-ink-secondary',
                                            )}
                                        >
                                            {practicePicked.simulatedPct >= 0 ? '+' : ''}
                                            {practicePicked.simulatedPct.toFixed(1)}%
                                        </span>
                                    </div>
                                    <p className="text-xs text-ink-secondary leading-relaxed">
                                        {practicePicked.outcomeNote}
                                    </p>
                                    <p className="text-xs font-medium text-ink">
                                        {practicePicked.analogy}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Step Dots & Prev/Next Controls */}
                    <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                            {steps.map((s, idx) => (
                                <span
                                    key={s.id}
                                    className={cn(
                                        'h-1.5 rounded-full transition-all',
                                        idx === stepIdx ? 'w-5 bg-brand-500' : 'w-1.5 bg-border-strong',
                                    )}
                                />
                            ))}
                        </div>

                        <div className="flex items-center gap-2">
                            {stepIdx > 0 && (
                                <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                                    className="gap-1"
                                >
                                    <ArrowLeft className="w-3.5 h-3.5" />
                                    Back
                                </Button>
                            )}
                            <Button
                                size="sm"
                                onClick={handleNext}
                                disabled={Boolean(step.isPractice && !practicePickId)}
                                className="gap-1.5"
                            >
                                {stepIdx === steps.length - 1 ? (
                                    <>
                                        <Sparkles className="w-3.5 h-3.5" />
                                        Start Day 1 (€5,000)
                                    </>
                                ) : step.isPractice ? (
                                    practicePickId ? (
                                        <>
                                            Next
                                            <ArrowRight className="w-3.5 h-3.5" />
                                        </>
                                    ) : (
                                        <>
                                            <BookOpen className="w-3.5 h-3.5" />
                                            Pick an option
                                        </>
                                    )
                                ) : (
                                    <>
                                        Next
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>,
        document.body,
    );
}
