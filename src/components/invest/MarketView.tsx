"use client";

import React, { useMemo, useState } from 'react';
import { ChevronRight, Lock, Search, ShieldAlert, Unlock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ASSET_CATEGORY_LABELS, ASSETS, AssetCategory } from '@/data/invest/assets';
import { AssetTicker } from '@/data/invest/marketHistory';
import {
    FREE_TRADING_UNLOCK_TURN,
    getPriceAtTurn,
    getTurnChangePct,
    getVisiblePriceHistory,
} from '@/lib/investEngine';
import { formatEuro } from '@/lib/format';
import { FinanceTerm } from './FinanceTerm';
import { InvestPlayerDoc } from '@/types/invest';
import { cn } from '@/lib/utils';

interface MarketViewProps {
    myPlayer: InvestPlayerDoc;
    currentTurn: number;
    seasonTurn: number;
    freeTradingUnlocked: boolean;
    freeTradingPausedForCatchUp: boolean;
    onSelectAsset: (ticker: AssetTicker) => void;
    onLearnTerm: (termId: string) => void;
}

const PULSE_TICKERS: AssetTicker[] = ['OP-AMERICA', 'OP-WORLD', 'OP-FINLAND', 'GOLD'];

export function MarketView({
    myPlayer,
    currentTurn,
    seasonTurn,
    freeTradingUnlocked,
    freeTradingPausedForCatchUp,
    onSelectAsset,
    onLearnTerm,
}: MarketViewProps) {
    const [search, setSearch] = useState('');
    const [cat, setCat] = useState<AssetCategory | 'all'>('all');

    const filteredAssets = useMemo(() => {
        const q = search.trim().toLowerCase();
        return ASSETS.filter((a) => {
            if (cat !== 'all' && a.category !== cat) return false;
            if (!q) return true;
            return (
                a.name.toLowerCase().includes(q) ||
                a.ticker.toLowerCase().includes(q) ||
                a.plainSummary.toLowerCase().includes(q)
            );
        });
    }, [cat, search]);

    const daysLeft = Math.max(0, FREE_TRADING_UNLOCK_TURN - currentTurn);

    return (
        <div className="space-y-4">
            {/* Fidelity-Style Compact Market Pulse Strip */}
            <div data-ftue-target="market-pulse" className="space-y-2">
                <div className="flex items-center justify-between px-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
                        Market Snapshot
                    </h3>
                    <FinanceTerm id="volatility" variant="chip" showInlineHebrew onLearnTerm={onLearnTerm}>
                        Volatility
                    </FinanceTerm>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {PULSE_TICKERS.map((ticker) => {
                        const asset = ASSETS.find((a) => a.ticker === ticker)!;
                        const price = getPriceAtTurn(ticker, currentTurn);
                        const chg = getTurnChangePct(ticker, currentTurn, 1);
                        const up = chg >= 0;
                        return (
                            <button
                                key={ticker}
                                type="button"
                                onClick={() => onSelectAsset(ticker)}
                                className="rounded-card border border-border bg-white p-3 text-left shadow-card hover:border-brand-300 hover:shadow-raised transition cursor-pointer"
                            >
                                <div className="text-xs font-bold text-ink truncate">{asset.shortName}</div>
                                <div className="mt-1 flex items-baseline justify-between gap-1">
                                    <span className="text-sm font-bold font-mono tabular-nums text-ink">
                                        {formatEuro(price)}
                                    </span>
                                    <span
                                        className={cn(
                                            'text-[11px] font-bold font-mono tabular-nums',
                                            up ? 'text-income' : 'text-expense',
                                        )}
                                    >
                                        {up ? '+' : ''}
                                        {chg.toFixed(1)}%
                                    </span>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Free Trading Status Banner */}
            <div
                className={cn(
                    'rounded-card border p-3.5 flex items-start gap-3',
                    freeTradingUnlocked
                        ? 'border-success-500/30 bg-success-50/70'
                        : freeTradingPausedForCatchUp
                          ? 'border-warning-600/30 bg-warning-50/80'
                          : 'border-brand-200 bg-brand-50/60',
                )}
            >
                {freeTradingUnlocked ? (
                    <Unlock className="w-5 h-5 text-success-600 shrink-0 mt-0.5" />
                ) : (
                    <Lock
                        className={cn(
                            'w-5 h-5 shrink-0 mt-0.5',
                            freeTradingPausedForCatchUp ? 'text-warning-600' : 'text-brand-600',
                        )}
                    />
                )}
                <div className="text-xs leading-relaxed">
                    {freeTradingUnlocked ? (
                        <>
                            <p className="font-bold text-success-700">Free trading is open</p>
                            <p className="text-ink-secondary mt-0.5">
                                Tap any fund or stock below to view its chart and buy or sell with your virtual cash.
                            </p>
                        </>
                    ) : freeTradingPausedForCatchUp ? (
                        <>
                            <p className="font-bold text-ink">
                                Free trading paused while catching up
                            </p>
                            <p className="text-ink-secondary mt-0.5">
                                Finish catching up to <strong>Day {seasonTurn}</strong> in the <strong>Day {currentTurn}</strong> tab to resume buying and selling freely.
                            </p>
                        </>
                    ) : (
                        <>
                            <p className="font-bold text-brand-700">
                                Explore mode · Trading opens Day {FREE_TRADING_UNLOCK_TURN} ({daysLeft} left)
                            </p>
                            <p className="text-ink-secondary mt-0.5">
                                In Month 1, invest through the <strong>Today</strong> tab’s 3 choices. Tap any asset below to check its chart and OP fees.
                            </p>
                        </>
                    )}
                </div>
            </div>

            {/* Search & Category Filter */}
            <div className="space-y-2.5">
                <div className="relative">
                    <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search OP funds or stocks (e.g. S&P 500, KONE, NVIDIA, Gold)..."
                        className="w-full rounded-control border border-border bg-white pl-9 pr-3 py-2.5 text-sm text-ink placeholder:text-ink-muted shadow-card focus:border-brand-500 focus:outline-none"
                    />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-0.5 -mx-1 px-1">
                    {(['all', 'op-fund', 'finnish-nordic', 'global-stock', 'defensive'] as const).map((c) => (
                        <button
                            key={c}
                            type="button"
                            onClick={() => setCat(c)}
                            className={cn(
                                'min-h-9 shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50',
                                cat === c
                                    ? 'bg-brand-500 text-white'
                                    : 'bg-white border border-border text-ink-secondary hover:text-ink',
                            )}
                        >
                            {ASSET_CATEGORY_LABELS[c]}
                        </button>
                    ))}
                </div>
            </div>

            {/* OP-Accessible Asset Catalog */}
            <Card>
                <CardContent className="p-2 sm:p-3 divide-y divide-border">
                    {filteredAssets.map((asset) => {
                        const price = getPriceAtTurn(asset.ticker, currentTurn);
                        const chg = getTurnChangePct(asset.ticker, currentTurn, 1);
                        const up = chg >= 0;
                        const owned = myPlayer.holdings[asset.ticker];
                        const spark = getVisiblePriceHistory(asset.ticker, currentTurn).slice(-14);

                        return (
                            <button
                                key={asset.ticker}
                                type="button"
                                onClick={() => onSelectAsset(asset.ticker)}
                                className="w-full py-3.5 px-2.5 flex items-center justify-between gap-3 text-left hover:bg-surface-subtle/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 rounded-control transition-colors cursor-pointer"
                            >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <div
                                        className="h-10 w-10 rounded-control flex items-center justify-center text-white text-xs font-bold shrink-0"
                                        style={{ backgroundColor: asset.color }}
                                    >
                                        {asset.ticker.replace('OP-', '').slice(0, 3)}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="text-sm font-bold text-ink truncate">
                                                {asset.name}
                                            </span>
                                            {owned && owned.shares > 0.0001 && (
                                                <Badge variant="brand" className="text-[10px] py-0.5">
                                                    Owned
                                                </Badge>
                                            )}
                                        </div>
                                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-ink-secondary flex-wrap">
                                            <span>{asset.opAccountBadge}</span>
                                            <span>·</span>
                                            <RiskDots level={asset.riskLevel} />
                                        </div>
                                    </div>
                                </div>

                                <div className="hidden sm:block w-20 shrink-0">
                                    <SparkSvg data={spark} positive={up} />
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    <div className="text-right">
                                        <div className="text-sm font-bold font-mono tabular-nums text-ink">
                                            {formatEuro(price)}
                                        </div>
                                        <div
                                            className={cn(
                                                'text-xs font-semibold font-mono tabular-nums',
                                                up ? 'text-income' : 'text-expense',
                                            )}
                                        >
                                            {up ? '+' : ''}
                                            {chg.toFixed(1)}%
                                        </div>
                                    </div>
                                    <ChevronRight className="w-4 h-4 text-ink-muted" />
                                </div>
                            </button>
                        );
                    })}

                    {filteredAssets.length === 0 && (
                        <div className="py-8 text-center text-sm text-ink-secondary flex flex-col items-center gap-2">
                            <ShieldAlert className="w-6 h-6 text-ink-muted" />
                            No instruments match &ldquo;{search}&rdquo;.
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

export function RiskDots({ level }: { level: 1 | 2 | 3 | 4 | 5 }) {
    const color =
        level <= 2 ? 'bg-success-500' : level === 3 ? 'bg-brand-500' : level === 4 ? 'bg-warning-600' : 'bg-danger-500';
    return (
        <span className="inline-flex items-center gap-1" title={`Risk level ${level} out of 5`}>
            <span>Risk {level}/5</span>
            <span className="inline-flex gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                    <span
                        key={n}
                        className={cn('h-1.5 w-1.5 rounded-full', n <= level ? color : 'bg-border-strong')}
                    />
                ))}
            </span>
        </span>
    );
}

function SparkSvg({ data, positive }: { data: number[]; positive: boolean }) {
    if (data.length < 2) return null;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const span = max - min || 1;
    const w = 72;
    const h = 24;
    const pts = data
        .map((v, i) => `${((i / (data.length - 1)) * w).toFixed(1)},${(h - ((v - min) / span) * (h - 4) - 2).toFixed(1)}`)
        .join(' ');
    return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-6" aria-hidden="true">
            <polyline fill="none" stroke={positive ? '#059669' : '#e2445c'} strokeWidth="1.8" strokeLinecap="round" points={pts} />
        </svg>
    );
}
