"use client";

import React, { useMemo, useState } from 'react';
import {
    Area,
    AreaChart,
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, Briefcase, ChevronRight, Coins, Compass, Wallet } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ASSET_CATEGORY_LABELS, ASSET_MAP, AssetCategory } from '@/data/invest/assets';
import { AssetTicker } from '@/data/invest/marketHistory';
import {
    buildBenchmarkCurve,
    computePortfolioSummary,
    getPriceAtTurn,
    getTurnChangePct,
    getVisiblePriceHistory,
    STARTING_CASH_EUR,
} from '@/lib/investEngine';
import { formatEuro, formatEuroCompact, formatEuroRounded } from '@/lib/format';
import { USER_PROFILES } from '@/lib/owners';
import { FinanceTerm } from './FinanceTerm';
import { InvestPlayerDoc, InvestPlayerId } from '@/types/invest';
import { cn } from '@/lib/utils';

type ChartRange = '10D' | '30D' | '90D' | 'ALL';

interface PortfolioViewProps {
    myPlayerId: InvestPlayerId;
    myPlayer: InvestPlayerDoc;
    partnerPlayer: InvestPlayerDoc;
    currentTurn: number;
    freeTradingUnlocked: boolean;
    onSelectAsset: (ticker: AssetTicker) => void;
    onGoToMarket: () => void;
    onLearnTerm: (termId: string) => void;
}

export function PortfolioView({
    myPlayerId,
    myPlayer,
    partnerPlayer,
    currentTurn,
    freeTradingUnlocked,
    onSelectAsset,
    onGoToMarket,
    onLearnTerm,
}: PortfolioViewProps) {
    const [range, setRange] = useState<ChartRange>('ALL');
    const [showPartner, setShowPartner] = useState(true);
    const [showBenchmark, setShowBenchmark] = useState(true);
    const [catFilter, setCatFilter] = useState<AssetCategory | 'all'>('all');

    const partnerId: InvestPlayerId = myPlayerId === 'eden' ? 'sivan' : 'eden';
    const myColor = USER_PROFILES[myPlayerId].color;
    const partnerColor = USER_PROFILES[partnerId].color;
    const partnerName = USER_PROFILES[partnerId].name;

    const summary = useMemo(() => computePortfolioSummary(myPlayer, currentTurn), [myPlayer, currentTurn]);
    const positiveTotal = summary.totalReturnEur >= 0;

    // Build combined chart series strictly up to currentTurn
    const chartData = useMemo(() => {
        const bench = buildBenchmarkCurve(currentTurn, 'OP-AMERICA');
        const myMap = new Map(myPlayer.history.map((h) => [h.turn, h.totalEur]));
        const partnerMap = new Map(partnerPlayer.history.map((h) => [h.turn, h.totalEur]));

        const full = bench.map((b) => ({
            turn: b.turn,
            label: `Day ${b.turn}`,
            me: myMap.get(b.turn) ?? STARTING_CASH_EUR,
            partner: partnerMap.get(b.turn) ?? STARTING_CASH_EUR,
            sp500: b.valueEur,
        }));

        if (range === '10D') return full.slice(-10);
        if (range === '30D') return full.slice(-30);
        if (range === '90D') return full.slice(-90);
        return full;
    }, [currentTurn, myPlayer.history, partnerPlayer.history, range]);

    // Build holdings rows
    const holdingsList = useMemo(() => {
        const rows = (Object.entries(myPlayer.holdings) as Array<[AssetTicker, { shares: number; avgCostEur: number } | undefined]>)
            .filter(([, pos]) => pos && pos.shares > 0.0001)
            .map(([ticker, pos]) => {
                const asset = ASSET_MAP[ticker];
                const price = getPriceAtTurn(ticker, currentTurn);
                const valueEur = pos!.shares * price;
                const costEur = pos!.shares * pos!.avgCostEur;
                const pnlEur = valueEur - costEur;
                const pnlPct = costEur > 0 ? (pnlEur / costEur) * 100 : 0;
                const turnChgPct = getTurnChangePct(ticker, currentTurn, 1);
                const weightPct = summary.totalEur > 0 ? (valueEur / summary.totalEur) * 100 : 0;
                const spark = getVisiblePriceHistory(ticker, currentTurn).slice(-12);
                return {
                    ticker,
                    asset,
                    shares: pos!.shares,
                    avgCostEur: pos!.avgCostEur,
                    price,
                    valueEur,
                    pnlEur,
                    pnlPct,
                    turnChgPct,
                    weightPct,
                    spark,
                };
            })
            .sort((a, b) => b.valueEur - a.valueEur);

        return rows;
    }, [currentTurn, myPlayer.holdings, summary.totalEur]);

    const filteredHoldings = useMemo(() => {
        if (catFilter === 'all') return holdingsList;
        return holdingsList.filter((h) => h.asset.category === catFilter);
    }, [catFilter, holdingsList]);

    // Balanced 4-card Top Movers grid (prioritizes owned holdings, pads with flagship OP funds so it never looks sparse)
    const topMovers = useMemo(() => {
        const ownedCards = [...holdingsList]
            .sort((a, b) => Math.abs(b.turnChgPct) - Math.abs(a.turnChgPct))
            .slice(0, 4)
            .map((h) => ({
                ticker: h.ticker,
                asset: h.asset,
                turnChgPct: h.turnChgPct,
                spark: h.spark,
                owned: true,
            }));

        const defaults: AssetTicker[] = ['OP-AMERICA', 'OP-WORLD', 'OP-FINLAND', 'GOLD'];
        const ownedSet = new Set(ownedCards.map((c) => c.ticker));
        for (const ticker of defaults) {
            if (ownedCards.length >= 4) break;
            if (ownedSet.has(ticker)) continue;
            ownedCards.push({
                ticker,
                asset: ASSET_MAP[ticker],
                turnChgPct: getTurnChangePct(ticker, currentTurn, 1),
                spark: getVisiblePriceHistory(ticker, currentTurn).slice(-12),
                owned: false,
            });
        }
        return ownedCards;
    }, [currentTurn, holdingsList]);

    // Compute clean Y-axis tick formatter so narrow ranges never repeat identical "€5K" ticks
    const yTickFormatter = useMemo(() => {
        const vals: number[] = [];
        for (const pt of chartData) {
            vals.push(pt.me);
            if (showPartner) vals.push(pt.partner);
            if (showBenchmark) vals.push(pt.sp500);
        }
        const span = vals.length ? Math.max(...vals) - Math.min(...vals) : 0;
        return (v: number) => (span < 1500 ? formatEuroRounded(v) : formatEuroCompact(v));
    }, [chartData, showBenchmark, showPartner]);

    const hasComparisonOverlay = showPartner || showBenchmark;

    return (
        <div className="space-y-4">
            {/* Hero Balance & Cash/Invested Split */}
            <Card data-ftue-target="portfolio-hero">
                <CardContent className="p-5">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                            <FinanceTerm id="portfolio" onLearnTerm={onLearnTerm}>
                                Total Portfolio
                            </FinanceTerm>
                        </div>
                        <Button
                            size="sm"
                            variant={freeTradingUnlocked ? 'primary' : 'secondary'}
                            onClick={onGoToMarket}
                            className="h-9 gap-1.5 px-3"
                        >
                            <Compass className="w-3.5 h-3.5" />
                            {freeTradingUnlocked ? 'Trade' : 'Explore'}
                        </Button>
                    </div>

                    <div className="mt-1 text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight text-ink">
                        {formatEuro(summary.totalEur)}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span
                            className={cn(
                                'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold font-mono tabular-nums',
                                positiveTotal
                                    ? 'bg-success-50 text-success-700'
                                    : 'bg-danger-50 text-danger-700',
                            )}
                        >
                            {positiveTotal ? (
                                <ArrowUpRight className="w-3.5 h-3.5" />
                            ) : (
                                <ArrowDownRight className="w-3.5 h-3.5" />
                            )}
                            {positiveTotal ? '+' : ''}
                            {formatEuro(summary.totalReturnEur)} ({positiveTotal ? '+' : ''}
                            {summary.totalReturnPct.toFixed(2)}%)
                        </span>
                        <span className="text-xs text-ink-secondary">
                            <FinanceTerm id="return" onLearnTerm={onLearnTerm}>
                                total return
                            </FinanceTerm>{' '}
                            on {formatEuroRounded(summary.contributedEur)} contributed
                        </span>
                    </div>

                    {/* Two pockets: Cash vs Invested */}
                    <div className="mt-4 grid grid-cols-2 gap-3">
                        <div className="rounded-control border border-border bg-surface-subtle/70 p-3.5">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                                <Wallet className="w-3.5 h-3.5 text-brand-500" />
                                Available Cash
                            </div>
                            <div className="mt-1 text-base sm:text-lg font-bold font-mono tabular-nums text-ink">
                                {formatEuro(summary.cashEur)}
                            </div>
                            <div className="text-xs text-ink-secondary mt-0.5">
                                {Math.round((summary.cashEur / Math.max(1, summary.totalEur)) * 100)}% uninvested
                            </div>
                        </div>
                        <div className="rounded-control border border-border bg-surface-subtle/70 p-3.5">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                                <Briefcase className="w-3.5 h-3.5 text-success-600" />
                                Invested Assets
                            </div>
                            <div className="mt-1 text-base sm:text-lg font-bold font-mono tabular-nums text-ink">
                                {formatEuro(summary.investedEur)}
                            </div>
                            <div className="text-xs text-ink-secondary mt-0.5">
                                {holdingsList.length} {holdingsList.length === 1 ? 'position' : 'positions'}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Portfolio Performance & Benchmark Chart (Monarch + Copilot style) */}
            <Card data-ftue-target="portfolio-chart">
                <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <CardTitle className="text-sm sm:text-base">Performance</CardTitle>
                            <p className="text-xs text-ink-secondary mt-0.5">
                                You vs. {partnerName} and the{' '}
                                <FinanceTerm id="benchmark" onLearnTerm={onLearnTerm}>
                                    S&amp;P 500
                                </FinanceTerm>
                            </p>
                        </div>
                        <div className="flex items-center gap-1 rounded-control bg-surface-inset p-0.5">
                            {(['10D', '30D', '90D', 'ALL'] as ChartRange[]).map((r) => (
                                <button
                                    key={r}
                                    type="button"
                                    onClick={() => setRange(r)}
                                    className={cn(
                                        'rounded-[6px] px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                                        range === r
                                            ? 'bg-white text-ink shadow-card'
                                            : 'text-ink-secondary hover:text-ink',
                                    )}
                                >
                                    {r}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Overlay toggle chips */}
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-subtle border border-border px-2.5 py-1 text-xs font-semibold text-ink">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: myColor }} />
                            You
                        </span>
                        <button
                            type="button"
                            onClick={() => setShowPartner((v) => !v)}
                            className={cn(
                                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                                showPartner
                                    ? 'bg-white border-border-strong text-ink shadow-card'
                                    : 'bg-surface-subtle border-transparent text-ink-muted',
                            )}
                        >
                            <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: showPartner ? partnerColor : '#cbd5e1' }}
                            />
                            {partnerName}
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowBenchmark((v) => !v)}
                            className={cn(
                                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                                showBenchmark
                                    ? 'bg-white border-border-strong text-ink shadow-card'
                                    : 'bg-surface-subtle border-transparent text-ink-muted',
                            )}
                        >
                            <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: showBenchmark ? '#64748b' : '#cbd5e1' }}
                            />
                            S&amp;P 500
                        </button>
                    </div>
                </CardHeader>

                <CardContent className="pt-2">
                    <div className="h-56 sm:h-64 w-full">
                        {chartData.length <= 1 ? (
                            <div className="h-full rounded-control border border-dashed border-border bg-surface-subtle/60 flex flex-col items-center justify-center text-center px-4">
                                <div className="text-lg font-bold font-mono tabular-nums text-ink">
                                    €5,000.00
                                </div>
                                <p className="text-xs text-ink-secondary mt-1 max-w-xs">
                                    Day 1 starting line. Your curve vs. {partnerName} and the S&amp;P 500 plots automatically from Day 2.
                                </p>
                            </div>
                        ) : (
                        <ResponsiveContainer width="100%" height="100%">
                            {hasComparisonOverlay ? (
                                <LineChart data={chartData} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef0f4" />
                                    <XAxis
                                        dataKey="label"
                                        tick={{ fontSize: 11, fill: '#8b93a1' }}
                                        tickLine={false}
                                        axisLine={false}
                                        minTickGap={24}
                                    />
                                    <YAxis
                                        domain={['auto', 'auto']}
                                        tickFormatter={yTickFormatter}
                                        tick={{ fontSize: 11, fill: '#8b93a1' }}
                                        tickLine={false}
                                        axisLine={false}
                                        width={60}
                                    />
                                    <Tooltip
                                        formatter={(value: unknown, name: unknown) => [
                                            formatEuro(Number(value ?? 0)),
                                            name === 'me'
                                                ? 'You'
                                                : name === 'partner'
                                                  ? partnerName
                                                  : 'S&P 500 (same deposits)',
                                        ]}
                                        contentStyle={{
                                            borderRadius: 12,
                                            borderColor: '#e3e6ec',
                                            boxShadow: '0 8px 20px rgba(16,24,40,0.08)',
                                            fontSize: 12,
                                        }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="me"
                                        stroke={myColor}
                                        strokeWidth={2.5}
                                        dot={chartData.length <= 2}
                                        activeDot={{ r: 5 }}
                                    />
                                    {showPartner && (
                                        <Line
                                            type="monotone"
                                            dataKey="partner"
                                            stroke={partnerColor}
                                            strokeWidth={2}
                                            dot={false}
                                        />
                                    )}
                                    {showBenchmark && (
                                        <Line
                                            type="monotone"
                                            dataKey="sp500"
                                            stroke="#64748b"
                                            strokeWidth={1.75}
                                            strokeDasharray="4 4"
                                            dot={false}
                                        />
                                    )}
                                </LineChart>
                            ) : (
                                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="portfolioAreaGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor={positiveTotal ? '#059669' : '#e2445c'} stopOpacity={0.22} />
                                            <stop offset="100%" stopColor={positiveTotal ? '#059669' : '#e2445c'} stopOpacity={0.0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef0f4" />
                                    <XAxis
                                        dataKey="label"
                                        tick={{ fontSize: 11, fill: '#8b93a1' }}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <YAxis
                                        domain={['auto', 'auto']}
                                        tickFormatter={yTickFormatter}
                                        tick={{ fontSize: 11, fill: '#8b93a1' }}
                                        tickLine={false}
                                        axisLine={false}
                                        width={60}
                                    />
                                    <Tooltip
                                        formatter={(value: unknown) => [formatEuro(Number(value ?? 0)), 'You']}
                                        contentStyle={{ borderRadius: 12, borderColor: '#e3e6ec', fontSize: 12 }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="me"
                                        stroke={positiveTotal ? '#059669' : '#e2445c'}
                                        strokeWidth={2.5}
                                        fill="url(#portfolioAreaGrad)"
                                    />
                                </AreaChart>
                            )}
                        </ResponsiveContainer>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Balanced 4-Card Top Movers Grid */}
            <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
                        {holdingsList.length > 0 ? 'Top Movers' : 'OP Funds to Watch'}
                    </h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {topMovers.map((m) => {
                        const up = m.turnChgPct >= 0;
                        return (
                            <button
                                key={m.ticker}
                                type="button"
                                onClick={() => onSelectAsset(m.ticker)}
                                className="rounded-card border border-border bg-white p-3.5 text-left shadow-card hover:border-brand-300 hover:shadow-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 transition cursor-pointer"
                            >
                                <div className="flex items-center justify-between gap-1">
                                    <span className="text-xs font-bold text-ink truncate">{m.asset.shortName}</span>
                                    {m.owned && (
                                        <span className="h-1.5 w-1.5 rounded-full bg-brand-500 shrink-0" title="Owned" />
                                    )}
                                </div>
                                <div className="text-[11px] text-ink-secondary truncate">{m.ticker}</div>
                                <MiniSparkline data={m.spark} positive={up} />
                                <span
                                    className={cn(
                                        'mt-2 inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-bold font-mono tabular-nums',
                                        up ? 'bg-success-50 text-success-700' : 'bg-danger-50 text-danger-700',
                                    )}
                                >
                                    {up ? '↗' : '↘'} {Math.abs(m.turnChgPct).toFixed(1)}%
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Holdings List */}
            <Card>
                <CardHeader className="pb-3 space-y-2.5">
                    <CardTitle className="text-sm sm:text-base">Your Holdings</CardTitle>
                    {holdingsList.length > 0 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-0.5 -mx-1 px-1">
                            {(['all', 'op-fund', 'finnish-nordic', 'global-stock', 'defensive'] as const).map((cat) => (
                                <button
                                    key={cat}
                                    type="button"
                                    onClick={() => setCatFilter(cat)}
                                    className={cn(
                                        'min-h-9 shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50',
                                        catFilter === cat
                                            ? 'bg-ink text-white'
                                            : 'bg-surface-inset text-ink-secondary hover:text-ink',
                                    )}
                                >
                                    {ASSET_CATEGORY_LABELS[cat]}
                                </button>
                            ))}
                        </div>
                    )}
                </CardHeader>
                <CardContent className="pt-0">
                    {holdingsList.length === 0 ? (
                        <div className="rounded-control border border-dashed border-border-strong bg-surface-subtle/50 p-6 text-center">
                            <Coins className="w-8 h-8 text-brand-500 mx-auto mb-2" />
                            <p className="text-sm font-semibold text-ink">All €5,000 is in cash</p>
                            <p className="text-xs text-ink-secondary mt-1 max-w-sm mx-auto">
                                Make your first pick in the <strong>Today</strong> tab to buy an OP fund or stock.
                            </p>
                        </div>
                    ) : filteredHoldings.length === 0 ? (
                        <p className="py-6 text-center text-xs text-ink-secondary">
                            No holdings in this category yet.
                        </p>
                    ) : (
                        <div className="divide-y divide-border">
                            {filteredHoldings.map((h) => {
                                const gain = h.pnlEur >= 0;
                                return (
                                    <button
                                        key={h.ticker}
                                        type="button"
                                        onClick={() => onSelectAsset(h.ticker)}
                                        className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-surface-subtle/60 -mx-2 px-2 rounded-control transition-colors cursor-pointer"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div
                                                className="h-9 w-9 rounded-control flex items-center justify-center text-white text-xs font-bold shrink-0"
                                                style={{ backgroundColor: h.asset.color }}
                                            >
                                                {h.ticker.replace('OP-', '').slice(0, 3)}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-sm font-bold text-ink truncate">
                                                        {h.asset.shortName}
                                                    </span>
                                                    <Badge variant="neutral" className="hidden sm:inline-flex text-[10px] py-0.5">
                                                        {h.weightPct.toFixed(0)}%
                                                    </Badge>
                                                </div>
                                                <div className="text-xs text-ink-secondary font-mono tabular-nums">
                                                    {h.shares.toFixed(2)} units · avg {formatEuro(h.avgCostEur)}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                            <div className="text-right">
                                                <div className="text-sm font-bold font-mono tabular-nums text-ink">
                                                    {formatEuroRounded(h.valueEur)}
                                                </div>
                                                <div
                                                    className={cn(
                                                        'text-xs font-semibold font-mono tabular-nums',
                                                        gain ? 'text-income' : 'text-expense',
                                                    )}
                                                >
                                                    {gain ? '+' : ''}
                                                    {formatEuro(h.pnlEur)} ({gain ? '+' : ''}
                                                    {h.pnlPct.toFixed(1)}%)
                                                </div>
                                            </div>
                                            <ChevronRight className="w-4 h-4 text-ink-muted" />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

function MiniSparkline({ data, positive }: { data: number[]; positive: boolean }) {
    if (data.length < 2) {
        return <div className="h-8 mt-2 rounded bg-surface-subtle" />;
    }
    const min = Math.min(...data);
    const max = Math.max(...data);
    const span = max - min || 1;
    const width = 112;
    const height = 28;
    const points = data
        .map((v, idx) => {
            const x = (idx / (data.length - 1)) * width;
            const y = height - ((v - min) / span) * (height - 4) - 2;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');
    const stroke = positive ? '#059669' : '#e2445c';

    return (
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-7 mt-2 overflow-visible" aria-hidden="true">
            <polyline fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={points} />
        </svg>
    );
}
