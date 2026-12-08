"use client";

import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
    ArrowRight,
    CheckCircle2,
    Clock,
    Coins,
    FastForward,
    History,
    Lightbulb,
    Lock,
    RefreshCw,
    Sparkles,
    Users,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ASSET_MAP } from '@/data/invest/assets';
import { getScenarioForTurn } from '@/data/invest/scenarios';
import { AssetTicker, TOTAL_TURNS } from '@/data/invest/marketHistory';
import {
    computePortfolioSummary,
    DAILY_CHOICE_MAX_EUR,
    getLargestSwapSource,
    getNextPaydayTurn,
    getPriceAtTurn,
    getTurnChangePct,
    isPaydayTurn,
    PAYDAY_AMOUNT_EUR,
    round2,
} from '@/lib/investEngine';
import { formatEuro } from '@/lib/format';
import { USER_PROFILES } from '@/lib/owners';
import { FinanceTerm } from './FinanceTerm';
import { RiskDots } from './MarketView';
import { InvestPlayerDoc, InvestPlayerId, ScenarioChoice, TurnDecisionDoc } from '@/types/invest';
import { cn } from '@/lib/utils';

interface DailyTurnViewProps {
    myPlayerId: InvestPlayerId;
    partnerPlayerId: InvestPlayerId;
    myPlayer: InvestPlayerDoc;
    partnerLastCompletedTurn: number;
    currentTurn: number;
    seasonTurn: number;
    isCatchingUp: boolean;
    myTodayDecision: TurnDecisionDoc | null;
    partnerTodayDecision: TurnDecisionDoc | null;
    myPrevDecision: TurnDecisionDoc | null;
    bothDoneToday: boolean;
    onSubmitChoice: (
        choice: ScenarioChoice,
        customAmountEur?: number,
        options?: { fundBySwap?: boolean },
    ) => Promise<{ ok: boolean; error?: string }>;
    onContinueCatchUp: () => void;
    onAdvanceTurnTogether: () => Promise<{ ok: boolean; error?: string }>;
    onSelectAsset: (ticker: AssetTicker) => void;
    onLearnTerm: (termId: string) => void;
}

const AMOUNT_PRESETS = [150, 300, 500, 750, DAILY_CHOICE_MAX_EUR];

export function DailyTurnView({
    myPlayerId,
    partnerPlayerId,
    myPlayer,
    partnerLastCompletedTurn,
    currentTurn,
    seasonTurn,
    isCatchingUp,
    myTodayDecision,
    partnerTodayDecision,
    myPrevDecision,
    bothDoneToday,
    onSubmitChoice,
    onContinueCatchUp,
    onAdvanceTurnTogether,
    onSelectAsset,
    onLearnTerm,
}: DailyTurnViewProps) {
    const partnerName = USER_PROFILES[partnerPlayerId].name;
    const myName = USER_PROFILES[myPlayerId].name;

    const scenario = useMemo(
        () => getScenarioForTurn(currentTurn, partnerName),
        [currentTurn, partnerName],
    );
    const prevScenario = useMemo(
        () => (currentTurn > 1 ? getScenarioForTurn(currentTurn - 1, partnerName) : null),
        [currentTurn, partnerName],
    );

    const [selectedChoiceId, setSelectedChoiceId] = useState<string>(scenario.choices[0].id);
    const [customAmount, setCustomAmount] = useState<number>(
        Math.min(DAILY_CHOICE_MAX_EUR, scenario.choices[0].defaultAmountEur ?? 500),
    );
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [confirmNextTurn, setConfirmNextTurn] = useState(false);
    const [advancing, setAdvancing] = useState(false);

    const selectedChoice =
        scenario.choices.find((c) => c.id === selectedChoiceId) ?? scenario.choices[0];

    const paydayToday = isPaydayTurn(currentTurn);
    const nextPayday = getNextPaydayTurn(currentTurn);
    const daysToPayday = nextPayday ? nextPayday - currentTurn : null;

    const selectedSwapSource = useMemo(() => {
        if (selectedChoice.actionType !== 'buy') return null;
        return getLargestSwapSource(myPlayer, currentTurn, [
            selectedChoice.primaryTicker,
            selectedChoice.secondaryTicker,
        ]);
    }, [currentTurn, myPlayer, selectedChoice.actionType, selectedChoice.primaryTicker, selectedChoice.secondaryTicker]);

    const allChoicesAreBuys = scenario.choices.every((c) => c.actionType === 'buy');

    // Yesterday's resolved outcome math (excludes today's Payday deposit so return stays honest)
    const prevOutcome = useMemo(() => {
        if (!prevScenario || !myPrevDecision) return null;
        const chosen =
            prevScenario.choices.find((c) => c.id === myPrevDecision.choiceId) ??
            (myPrevDecision.choiceId.endsWith('-hold-payday')
                ? ({
                      processRating: 'balanced',
                      processNote:
                          'Staying invested and waiting for fresh payday cash avoids forced selling.',
                  } as const)
                : undefined);
        const nowTotal = computePortfolioSummary(myPlayer, currentTurn).totalEur;
        const paydayAdjustment = isPaydayTurn(currentTurn) ? PAYDAY_AMOUNT_EUR : 0;
        const deltaEur = round2(nowTotal - paydayAdjustment - myPrevDecision.portfolioBeforeEur);
        const deltaPct =
            myPrevDecision.portfolioBeforeEur > 0
                ? (deltaEur / myPrevDecision.portfolioBeforeEur) * 100
                : 0;
        return { chosen, deltaEur, deltaPct };
    }, [currentTurn, myPlayer, myPrevDecision, prevScenario]);

    const handleSelectChoice = (c: ScenarioChoice) => {
        setSelectedChoiceId(c.id);
        setError(null);
        const defaultAmt = Math.min(DAILY_CHOICE_MAX_EUR, c.defaultAmountEur ?? 500);
        if (myPlayer.cashEur >= 10) {
            setCustomAmount(Math.min(defaultAmt, Math.max(10, Math.floor(myPlayer.cashEur))));
        } else {
            setCustomAmount(Math.min(defaultAmt, 300));
        }
    };

    const handleLockIn = async () => {
        setSubmitting(true);
        setError(null);
        try {
            const desiredBuy =
                selectedChoice.allowAmountSelect && selectedChoice.actionType === 'buy'
                    ? Math.min(DAILY_CHOICE_MAX_EUR, customAmount)
                    : Math.min(DAILY_CHOICE_MAX_EUR, selectedChoice.defaultAmountEur ?? 500);
            const needsSwap = selectedChoice.actionType === 'buy' && myPlayer.cashEur < 10;
            const amountToSend =
                selectedChoice.actionType === 'buy'
                    ? needsSwap
                        ? Math.min(desiredBuy, selectedSwapSource?.valueEur ?? desiredBuy)
                        : Math.min(desiredBuy, myPlayer.cashEur)
                    : selectedChoice.defaultAmountEur;

            const res = await onSubmitChoice(selectedChoice, amountToSend, { fundBySwap: needsSwap });
            if (!res.ok) {
                setError(res.error ?? 'Could not submit choice.');
            } else {
                confetti({
                    particleCount: 42,
                    spread: 58,
                    origin: { y: 0.72 },
                });
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleHoldForPayday = async () => {
        setSubmitting(true);
        setError(null);
        try {
            const holdChoice: ScenarioChoice = {
                id: `t${currentTurn}-hold-payday`,
                label: 'Hold & Wait for Payday',
                shortLabel: 'Hold for Payday',
                description: 'Keep your existing holdings untouched until the next +€500 payday.',
                actionType: 'hold',
                riskLevel: 1,
                processRating: 'balanced',
                processNote: 'Staying invested and waiting for fresh payday cash avoids forced selling.',
                termIds: ['liquidity', 'dca'],
            };
            const res = await onSubmitChoice(holdChoice, 0);
            if (!res.ok) {
                setError(res.error ?? 'Could not submit hold.');
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleAdvanceTogether = async () => {
        setAdvancing(true);
        try {
            const res = await onAdvanceTurnTogether();
            if (res.ok) {
                setConfirmNextTurn(false);
            } else if (res.error) {
                setError(res.error);
            }
        } finally {
            setAdvancing(false);
        }
    };

    const processBadge = (rating?: ScenarioChoice['processRating']) => {
        if (rating === 'prudent') return { label: 'Good call', variant: 'success' as const };
        if (rating === 'balanced') return { label: 'Balanced', variant: 'brand' as const };
        if (rating === 'speculative') return { label: 'Risky', variant: 'warning' as const };
        return { label: 'Trap', variant: 'danger' as const };
    };

    const missedDaysBehind = Math.max(0, seasonTurn - currentTurn);
    const nextIsToday = currentTurn + 1 === seasonTurn;

    return (
        <div className="space-y-4">
            {/* Catch-Up Mode Banner (strict fog-of-war on future days) */}
            {isCatchingUp && (
                <div className="rounded-card border border-warning-600/30 bg-warning-50/85 px-4 py-3 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 text-xs sm:text-sm min-w-0">
                        <FastForward className="w-4 h-4 text-warning-600 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                            <p className="font-bold text-ink">
                                Catching up · Day {currentTurn} of {seasonTurn}
                            </p>
                            <p className="text-xs text-ink-secondary leading-relaxed">
                                {missedDaysBehind === 1
                                    ? `1 missed day before today (Day ${seasonTurn}).`
                                    : `${missedDaysBehind} missed days before today (Day ${seasonTurn}).`}{' '}
                                Prices, charts, and paydays stay locked to Day {currentTurn} so nothing is spoiled.
                            </p>
                        </div>
                    </div>
                    <Badge variant="warning" className="shrink-0 font-mono">
                        {missedDaysBehind}d behind
                    </Badge>
                </div>
            )}

            {/* Monthly Payday Banner (every 3 turns = ~1 simulated month) */}
            {paydayToday && (
                <div className="rounded-card border border-success-500/30 bg-success-50/80 px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                        <Coins className="w-4 h-4 text-success-600 shrink-0" />
                        <span className="font-semibold text-success-700">
                            Monthly Payday: +€{PAYDAY_AMOUNT_EUR} added to your cash
                        </span>
                    </div>
                    <span className="text-xs font-mono font-bold text-success-700 shrink-0">
                        {formatEuro(myPlayer.cashEur)}
                    </span>
                </div>
            )}

            {/* 1. YESTERDAY'S RESULT + REAL HISTORY FLASHBACK + TAKEAWAY */}
            {prevScenario && (
                <Card className="border-brand-200/80 bg-gradient-to-br from-white to-brand-50/35">
                    <CardHeader className="pb-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <History className="w-4 h-4 text-brand-600" />
                                <CardTitle className="text-sm sm:text-base">
                                    Day {prevScenario.turn} Flashback
                                </CardTitle>
                            </div>
                            <Badge variant="brand">{prevScenario.flashback.realPeriodLabel}</Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-3 text-xs sm:text-sm">
                        <p className="text-ink-secondary leading-relaxed">
                            {prevScenario.flashback.whatHappened}
                        </p>

                        {prevOutcome && (
                            <div className="rounded-control border border-border bg-white p-3 space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-semibold text-ink text-xs">
                                        Your pick: {myPrevDecision?.choiceLabel}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        {prevOutcome.chosen && (
                                            <Badge variant={processBadge(prevOutcome.chosen.processRating).variant}>
                                                {processBadge(prevOutcome.chosen.processRating).label}
                                            </Badge>
                                        )}
                                        <span
                                            className={cn(
                                                'font-mono font-bold text-xs tabular-nums',
                                                prevOutcome.deltaEur >= 0 ? 'text-income' : 'text-expense',
                                            )}
                                        >
                                            {prevOutcome.deltaEur >= 0 ? '+' : ''}
                                            {formatEuro(prevOutcome.deltaEur)} ({prevOutcome.deltaPct >= 0 ? '+' : ''}
                                            {prevOutcome.deltaPct.toFixed(1)}%)
                                        </span>
                                    </div>
                                </div>
                                {prevOutcome.chosen && (
                                    <p className="text-xs text-ink-secondary leading-relaxed">
                                        {prevOutcome.chosen.processNote}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Takeaway + Everyday Example */}
                        <div className="rounded-control border border-warning-600/20 bg-warning-50/80 p-3 flex items-start gap-2.5">
                            <Lightbulb className="w-4 h-4 text-warning-600 shrink-0 mt-0.5" />
                            <div className="space-y-1 text-xs">
                                <div className="font-bold text-ink">
                                    {prevScenario.pearlOfWisdom.title}
                                </div>
                                <p className="text-ink-secondary leading-relaxed">
                                    {prevScenario.pearlOfWisdom.lesson}
                                </p>
                                <p className="text-ink font-medium leading-relaxed">
                                    {prevScenario.pearlOfWisdom.analogy}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* 2. TODAY'S MARKET BRIEF & 3-CHOICE DECISION CARD */}
            <Card data-ftue-target="daily-decision">
                <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Badge variant="brand">
                                Day {scenario.turn} · {scenario.chapterTitle}
                            </Badge>
                            <span className="text-[11px] font-medium text-ink-muted">
                                Date hidden
                            </span>
                        </div>
                        <span className="text-xs font-mono font-semibold text-ink-secondary">
                            Cash: {formatEuro(myPlayer.cashEur)}
                        </span>
                    </div>
                    <CardTitle className="text-lg sm:text-xl pt-1 leading-snug">
                        {scenario.headline}
                    </CardTitle>
                </CardHeader>

                <CardContent className="space-y-4">
                    {/* Short layman bullets */}
                    <ul className="space-y-1.5 text-sm text-ink-secondary">
                        {scenario.briefBullets.map((b, i) => (
                            <li key={i} className="flex items-start gap-2">
                                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-brand-500 shrink-0" />
                                <span className="leading-relaxed">{b}</span>
                            </li>
                        ))}
                    </ul>

                    {/* Featured Ticker Mini-Pills (compact 3-col strip with zero truncation on mobile) */}
                    <div className="grid grid-cols-3 gap-2">
                        {scenario.featuredTickers.map((t) => {
                            const asset = ASSET_MAP[t];
                            const price = getPriceAtTurn(t, currentTurn);
                            const chg = getTurnChangePct(t, currentTurn, 1);
                            const up = chg >= 0;
                            return (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => onSelectAsset(t)}
                                    className="rounded-control border border-border bg-surface-subtle/80 px-2.5 py-2 text-left hover:border-brand-300 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 transition cursor-pointer min-w-0"
                                >
                                    <div className="flex items-center gap-1.5 min-w-0">
                                        <span
                                            className="h-2 w-2 rounded-full shrink-0"
                                            style={{ backgroundColor: asset.color }}
                                        />
                                        <span className="text-[11px] sm:text-xs font-bold text-ink truncate">
                                            {asset.shortName}
                                        </span>
                                    </div>
                                    <div className="mt-1 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 text-[11px] font-mono tabular-nums">
                                        <span className="text-ink-secondary">{formatEuro(price)}</span>
                                        <span className={cn('font-bold', up ? 'text-income' : 'text-expense')}>
                                            {up ? '+' : ''}
                                            {chg.toFixed(1)}%
                                        </span>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Key English + Hebrew Terms for Today */}
                    <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-0.5 -mx-1 px-1 sm:flex-wrap sm:overflow-visible">
                        <span className="text-xs font-semibold text-ink-secondary shrink-0 mr-0.5">
                            Terms:
                        </span>
                        {scenario.termIds.map((tid) => (
                            <FinanceTerm
                                key={tid}
                                id={tid}
                                variant="chip"
                                showInlineHebrew
                                onLearnTerm={onLearnTerm}
                                className="shrink-0 whitespace-nowrap py-1"
                            />
                        ))}
                    </div>

                    {/* EITHER: Decision Selector OR Locked-In State */}
                    {!myTodayDecision ? (
                        <div className="space-y-3 pt-1">
                            <div className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
                                {isCatchingUp ? `Pick Day ${currentTurn}’s move` : 'Pick today’s move'}
                            </div>

                            <div className="space-y-2.5" role="radiogroup" aria-label="Today's investing choices">
                                {scenario.choices.map((choice, idx) => {
                                    const active = selectedChoice.id === choice.id;
                                    const swapSource =
                                        choice.actionType === 'buy' && myPlayer.cashEur < 10
                                            ? getLargestSwapSource(myPlayer, currentTurn, [
                                                  choice.primaryTicker,
                                                  choice.secondaryTicker,
                                              ])
                                            : null;
                                    const needsSwap = choice.actionType === 'buy' && myPlayer.cashEur < 10 && Boolean(swapSource);
                                    const blockedNoFunds =
                                        choice.actionType === 'buy' && myPlayer.cashEur < 10 && !swapSource;
                                    const maxFunding = needsSwap
                                        ? Math.min(DAILY_CHOICE_MAX_EUR, swapSource?.valueEur ?? 0)
                                        : Math.min(DAILY_CHOICE_MAX_EUR, myPlayer.cashEur);
                                    const effectiveAmount = Math.min(customAmount, maxFunding);

                                    return (
                                        <div
                                            key={choice.id}
                                            role="radio"
                                            aria-checked={active}
                                            tabIndex={blockedNoFunds ? -1 : 0}
                                            onClick={() => !blockedNoFunds && handleSelectChoice(choice)}
                                            onKeyDown={(e) => {
                                                if ((e.key === 'Enter' || e.key === ' ') && !blockedNoFunds) {
                                                    e.preventDefault();
                                                    handleSelectChoice(choice);
                                                }
                                            }}
                                            className={cn(
                                                'rounded-card border p-4 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50',
                                                active
                                                    ? 'border-brand-500 bg-brand-50/45 ring-2 ring-brand-500/15'
                                                    : 'border-border bg-white hover:border-border-strong',
                                                blockedNoFunds && 'opacity-50 cursor-not-allowed',
                                            )}
                                        >
                                            <div className="flex items-start gap-3">
                                                <span
                                                    className={cn(
                                                        'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                                                        active
                                                            ? 'bg-brand-500 text-white'
                                                            : 'bg-surface-inset text-ink-secondary',
                                                    )}
                                                >
                                                    {String.fromCharCode(65 + idx)}
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <div className="text-sm font-bold text-ink leading-snug">
                                                        {choice.label}
                                                    </div>
                                                    <p className="mt-1 text-xs sm:text-sm text-ink-secondary leading-relaxed">
                                                        {choice.description}
                                                    </p>
                                                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
                                                        <RiskDots level={choice.riskLevel} />
                                                        {needsSwap && swapSource && (
                                                            <span className="inline-flex items-center gap-1 text-brand-700 font-semibold">
                                                                <RefreshCw className="w-3 h-3" />
                                                                Swap from {ASSET_MAP[swapSource.ticker].shortName}
                                                            </span>
                                                        )}
                                                        {blockedNoFunds && (
                                                            <span className="text-danger-600 font-semibold">
                                                                No cash or swap source
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Amount Preset Selector (capped at €1,000 daily max; supports low-cash Swap) */}
                                            {active && choice.allowAmountSelect && choice.actionType === 'buy' && !blockedNoFunds && (
                                                <div
                                                    className="mt-3.5 pl-9 pt-3 border-t border-brand-200/60 space-y-2.5"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    {needsSwap && swapSource && (
                                                        <p className="text-xs text-brand-700 bg-brand-50 rounded-control px-2.5 py-1.5">
                                                            Low cash: trims {formatEuro(effectiveAmount)} from{' '}
                                                            <strong>{ASSET_MAP[swapSource.ticker].shortName}</strong> to fund this move.
                                                        </p>
                                                    )}
                                                    <div className="flex items-center justify-between text-xs">
                                                        <span className="font-semibold text-ink">
                                                            Amount (max €{DAILY_CHOICE_MAX_EUR})
                                                        </span>
                                                        <span className="font-mono font-bold text-brand-700">
                                                            {formatEuro(effectiveAmount)}
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-wrap gap-2">
                                                        {AMOUNT_PRESETS.map((amt) => {
                                                            const disabled = amt > maxFunding;
                                                            return (
                                                                <button
                                                                    key={amt}
                                                                    type="button"
                                                                    disabled={disabled}
                                                                    onClick={() => setCustomAmount(amt)}
                                                                    className={cn(
                                                                        'min-h-9 rounded-control border px-3 py-1.5 text-xs font-bold font-mono transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 disabled:opacity-35',
                                                                        Math.abs(effectiveAmount - amt) < 1
                                                                            ? 'border-brand-500 bg-brand-500 text-white'
                                                                            : 'border-border bg-white text-ink hover:border-brand-300',
                                                                    )}
                                                                >
                                                                    €{amt}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            {error && (
                                <p className="rounded-control bg-danger-50 px-3 py-2 text-xs font-semibold text-danger-700">
                                    {error}
                                </p>
                            )}

                            <Button
                                onClick={handleLockIn}
                                disabled={
                                    submitting ||
                                    (selectedChoice.actionType === 'buy' &&
                                        myPlayer.cashEur < 10 &&
                                        !selectedSwapSource)
                                }
                                className="w-full gap-2 py-3 text-sm"
                            >
                                <Sparkles className="w-4 h-4" />
                                {submitting
                                    ? 'Locking in move...'
                                    : selectedChoice.actionType === 'buy' &&
                                        myPlayer.cashEur < 10 &&
                                        selectedSwapSource
                                      ? `Swap & Lock In: ${selectedChoice.shortLabel}`
                                      : `Lock In: ${selectedChoice.shortLabel}`}
                                <ArrowRight className="w-4 h-4" />
                            </Button>

                            {/* Zero-Cash Rescue: never soft-lock on buy-only turns */}
                            {allChoicesAreBuys && myPlayer.cashEur < 150 && (
                                <Button
                                    variant="secondary"
                                    onClick={handleHoldForPayday}
                                    disabled={submitting}
                                    className="w-full gap-2 text-xs"
                                >
                                    <Clock className="w-3.5 h-3.5 text-ink-secondary" />
                                    {daysToPayday !== null
                                        ? `Hold & wait for +€${PAYDAY_AMOUNT_EUR} payday (${daysToPayday}d)`
                                        : 'Hold existing positions'}
                                </Button>
                            )}
                        </div>
                    ) : (
                        /* LOCKED-IN CONFIRMATION + BLIND PARTNER REVEAL + COUCH FAST-FORWARD */
                        <div className="space-y-3 pt-1">
                            <div className="rounded-card border border-success-500/30 bg-success-50/70 p-4 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-success-700">
                                        <CheckCircle2 className="w-4 h-4" />
                                        Day {currentTurn} locked in
                                    </span>
                                    {myTodayDecision.amountEur > 0 && (
                                        <span className="font-mono text-xs font-bold text-success-700">
                                            {formatEuro(myTodayDecision.amountEur)}{' '}
                                            {myTodayDecision.actionType === 'sell'
                                                ? 'sold'
                                                : myTodayDecision.actionType === 'rebalance'
                                                  ? 'rebalanced'
                                                  : 'invested'}
                                        </span>
                                    )}
                                </div>
                                <p className="text-xs text-ink">
                                    Your pick: <strong>{myTodayDecision.choiceLabel}</strong>
                                </p>
                            </div>

                            {/* Blind Partner Status vs. Side-by-Side Reveal */}
                            {bothDoneToday && partnerTodayDecision ? (
                                <div className="rounded-card border border-brand-200 bg-brand-50/50 p-4 space-y-3">
                                    <div className="flex items-center gap-2 text-sm font-bold text-brand-700">
                                        <Users className="w-4 h-4" />
                                        {isCatchingUp ? `Day ${currentTurn} picks` : 'Today’s picks'}
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        <div className="rounded-control bg-white border border-border p-3 text-xs">
                                            <div className="font-bold text-ink mb-1">{myName} (You)</div>
                                            <div className="text-brand-700 font-semibold">
                                                {myTodayDecision.choiceLabel}
                                            </div>
                                            {myTodayDecision.amountEur > 0 && (
                                                <div className="text-ink-secondary font-mono mt-0.5">
                                                    {formatEuro(myTodayDecision.amountEur)}
                                                </div>
                                            )}
                                        </div>
                                        <div className="rounded-control bg-white border border-border p-3 text-xs">
                                            <div className="font-bold text-ink mb-1">{partnerName}</div>
                                            <div className="text-brand-700 font-semibold">
                                                {partnerTodayDecision.choiceLabel}
                                            </div>
                                            {partnerTodayDecision.amountEur > 0 && (
                                                <div className="text-ink-secondary font-mono mt-0.5">
                                                    {formatEuro(partnerTodayDecision.amountEur)}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* "Next Turn Together" Couch Fast-Forward (only when caught up to seasonTurn) */}
                                    {!isCatchingUp && currentTurn < TOTAL_TURNS && (
                                        <div className="pt-1 border-t border-brand-200/70">
                                            {!confirmNextTurn ? (
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    onClick={() => setConfirmNextTurn(true)}
                                                    className="w-full gap-1.5"
                                                >
                                                    <FastForward className="w-4 h-4 text-brand-600" />
                                                    Next day together (Day {currentTurn + 1})
                                                </Button>
                                            ) : (
                                                <div className="rounded-control bg-white border border-brand-300 p-3 space-y-2">
                                                    <p className="text-xs text-ink">
                                                        Move both <strong>you &amp; {partnerName}</strong> to{' '}
                                                        <strong>Day {currentTurn + 1}</strong> now?
                                                    </p>
                                                    <div className="flex gap-2">
                                                        <Button
                                                            size="sm"
                                                            onClick={handleAdvanceTogether}
                                                            disabled={advancing}
                                                            className="flex-1"
                                                        >
                                                            {advancing ? 'Advancing...' : `Start Day ${currentTurn + 1}`}
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="secondary"
                                                            onClick={() => setConfirmNextTurn(false)}
                                                        >
                                                            Wait till tomorrow
                                                        </Button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                    {!isCatchingUp && currentTurn >= TOTAL_TURNS && (
                                        <div className="pt-2 border-t border-brand-200/70 text-xs font-semibold text-brand-700 text-center">
                                            Season complete! You and {partnerName} finished all {TOTAL_TURNS} turns of the 10-year market journey.
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="rounded-card border border-border bg-surface-subtle/70 p-3.5 flex items-center justify-between gap-3 text-xs">
                                    <div className="flex items-center gap-2.5 text-ink-secondary">
                                        <Lock className="w-4 h-4 text-ink-muted shrink-0" />
                                        <span>
                                            {!isCatchingUp && partnerLastCompletedTurn < currentTurn - 1 ? (
                                                <>
                                                    Waiting for <strong>{partnerName}</strong> to catch up to Day {currentTurn}{' '}
                                                    (currently on Day {partnerLastCompletedTurn + 1}). Moves reveal once both lock in.
                                                </>
                                            ) : (
                                                <>
                                                    Waiting for <strong>{partnerName}</strong> to pick Day {currentTurn}. Moves reveal once both lock in.
                                                </>
                                            )}
                                        </span>
                                    </div>
                                    <Clock className="w-4 h-4 text-ink-muted shrink-0" />
                                </div>
                            )}

                            {/* Personal Catch-Up Continuation (advance only yourself to the next already-unlocked day) */}
                            {isCatchingUp && (
                                <Button
                                    onClick={onContinueCatchUp}
                                    className="w-full gap-2 py-3 text-sm"
                                >
                                    <FastForward className="w-4 h-4" />
                                    {nextIsToday
                                        ? `Continue to Today (Day ${currentTurn + 1})`
                                        : `Continue Catch-Up · Day ${currentTurn + 1} of ${seasonTurn}`}
                                    <ArrowRight className="w-4 h-4" />
                                </Button>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
