"use client";

import React from 'react';
import { CheckCircle2, Clock, Coins, Flame, Lock, Trophy, Unlock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { USER_PROFILES } from '@/lib/owners';
import {
    computePortfolioSummary,
    FREE_TRADING_UNLOCK_TURN,
    getNextPaydayTurn,
    isPaydayTurn,
    PAYDAY_AMOUNT_EUR,
} from '@/lib/investEngine';
import { formatEuroRounded } from '@/lib/format';
import { InvestPlayerDoc, InvestPlayerId } from '@/types/invest';
import { cn } from '@/lib/utils';

interface CompetitionBannerProps {
    myPlayerId: InvestPlayerId;
    eden: InvestPlayerDoc;
    sivan: InvestPlayerDoc;
    currentTurn: number;
    seasonTurn: number;
    edenDoneToday: boolean;
    sivanDoneToday: boolean;
    freeTradingUnlocked: boolean;
    freeTradingPausedForCatchUp: boolean;
}

export function CompetitionBanner({
    myPlayerId,
    eden,
    sivan,
    currentTurn,
    seasonTurn,
    edenDoneToday,
    sivanDoneToday,
    freeTradingUnlocked,
    freeTradingPausedForCatchUp,
}: CompetitionBannerProps) {
    const edenSum = computePortfolioSummary(eden, currentTurn, {
        preferHistoricalSnapshot: myPlayerId !== 'eden',
    });
    const sivanSum = computePortfolioSummary(sivan, currentTurn, {
        preferHistoricalSnapshot: myPlayerId !== 'sivan',
    });

    const leader: InvestPlayerId | 'tie' =
        Math.abs(edenSum.totalEur - sivanSum.totalEur) < 0.5
            ? 'tie'
            : edenSum.totalEur > sivanSum.totalEur
              ? 'eden'
              : 'sivan';

    const rows = [
        {
            id: 'eden' as const,
            name: USER_PROFILES.eden.name,
            color: USER_PROFILES.eden.color,
            summary: edenSum,
            streak: eden.streak,
            doneToday: edenDoneToday,
            isMe: myPlayerId === 'eden',
        },
        {
            id: 'sivan' as const,
            name: USER_PROFILES.sivan.name,
            color: USER_PROFILES.sivan.color,
            summary: sivanSum,
            streak: sivan.streak,
            doneToday: sivanDoneToday,
            isMe: myPlayerId === 'sivan',
        },
    ].sort((a, b) => Number(b.isMe) - Number(a.isMe));

    const daysUntilUnlock = Math.max(0, FREE_TRADING_UNLOCK_TURN - currentTurn);
    const unlockPct = Math.min(100, Math.round((currentTurn / FREE_TRADING_UNLOCK_TURN) * 100));
    const paydayToday = isPaydayTurn(currentTurn);
    const nextPayday = getNextPaydayTurn(currentTurn);
    const daysToPayday = nextPayday ? nextPayday - currentTurn : null;

    return (
        <Card data-ftue-target="competition-banner" className="overflow-hidden">
            <CardContent className="p-3.5 sm:p-4 space-y-3">
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    {rows.map((p) => {
                        const positive = p.summary.totalReturnEur >= 0;
                        const isLeader = leader === p.id;
                        return (
                            <div
                                key={p.id}
                                className={cn(
                                    'rounded-control border p-3 transition-colors',
                                    p.isMe
                                        ? 'border-brand-200 bg-brand-50/35'
                                        : 'border-border bg-surface-subtle/50',
                                )}
                            >
                                <div className="flex items-center justify-between gap-1.5 mb-1.5">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <span
                                            className="h-2.5 w-2.5 rounded-full shrink-0 ring-2 ring-white"
                                            style={{ backgroundColor: p.color }}
                                        />
                                        <span className="text-sm font-bold text-ink truncate">
                                            {p.name}
                                            {p.isMe && (
                                                <span className="ml-1 text-[11px] font-medium text-ink-secondary">
                                                    (You)
                                                </span>
                                            )}
                                        </span>
                                    </div>
                                    {isLeader && currentTurn > 1 && (
                                        <Trophy className="w-3.5 h-3.5 text-warning-600 shrink-0" />
                                    )}
                                </div>

                                <div className="flex items-baseline justify-between gap-1 flex-wrap">
                                    <span className="text-base sm:text-lg font-bold font-mono tabular-nums text-ink">
                                        {formatEuroRounded(p.summary.totalEur)}
                                    </span>
                                    <span
                                        className={cn(
                                            'text-xs font-semibold font-mono tabular-nums',
                                            positive ? 'text-income' : 'text-expense',
                                        )}
                                    >
                                        {positive ? '+' : ''}
                                        {p.summary.totalReturnPct.toFixed(1)}%
                                    </span>
                                </div>

                                <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                                    <span className="inline-flex items-center gap-1 whitespace-nowrap text-ink-secondary font-medium">
                                        <Flame className="w-3.5 h-3.5 text-warning-600 shrink-0" />
                                        <span>
                                            {p.streak}d<span className="hidden sm:inline"> streak</span>
                                        </span>
                                    </span>
                                    {p.doneToday ? (
                                        <span className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-success-700">
                                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                            Locked in
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 whitespace-nowrap text-ink-secondary">
                                            <Clock className="w-3.5 h-3.5 shrink-0" />
                                            Waiting
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Status Strip: Monthly Payday Heartbeat + Day 30 Free Trading */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-surface-subtle px-3 py-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                        {freeTradingUnlocked ? (
                            <>
                                <Unlock className="w-3.5 h-3.5 text-success-600 shrink-0" />
                                <span className="font-semibold text-success-700 truncate">
                                    Free trading open
                                </span>
                            </>
                        ) : freeTradingPausedForCatchUp ? (
                            <>
                                <Lock className="w-3.5 h-3.5 text-warning-600 shrink-0" />
                                <span className="text-ink-secondary truncate">
                                    Free trading paused · catch up to{' '}
                                    <strong className="text-ink font-mono">Day {seasonTurn}</strong>
                                </span>
                            </>
                        ) : (
                            <>
                                <Lock className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                                <span className="text-ink-secondary truncate">
                                    Free trading in{' '}
                                    <strong className="text-ink font-mono">{daysUntilUnlock}d</strong>
                                </span>
                                <div className="hidden sm:block w-16 h-1.5 rounded-full bg-surface-inset overflow-hidden shrink-0">
                                    <div
                                        className="h-full rounded-full bg-brand-500 transition-all"
                                        style={{ width: `${unlockPct}%` }}
                                    />
                                </div>
                            </>
                        )}
                    </div>

                    {paydayToday ? (
                        <Badge variant="success" className="gap-1">
                            <Coins className="w-3 h-3" />
                            Payday +€{PAYDAY_AMOUNT_EUR}
                        </Badge>
                    ) : daysToPayday !== null ? (
                        <span className="inline-flex items-center gap-1 text-ink-secondary whitespace-nowrap">
                            <Coins className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                            <span>
                                +€{PAYDAY_AMOUNT_EUR} in{' '}
                                <strong className="text-ink font-mono">{daysToPayday}d</strong>
                            </span>
                        </span>
                    ) : (
                        <Badge variant="success">Graduated</Badge>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
