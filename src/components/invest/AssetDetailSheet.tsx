"use client";

import React, { useMemo, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowDownRight, ArrowUpRight, Building2, Lock, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ASSET_MAP } from '@/data/invest/assets';
import { AssetTicker } from '@/data/invest/marketHistory';
import {
    FREE_TRADING_UNLOCK_TURN,
    getPriceAtTurn,
    getTurnChangePct,
    getVisiblePriceHistory,
    round2,
} from '@/lib/investEngine';
import { formatEuro } from '@/lib/format';
import { FinanceTerm } from './FinanceTerm';
import { RiskDots } from './MarketView';
import { InvestPlayerDoc } from '@/types/invest';
import { cn } from '@/lib/utils';

interface AssetDetailSheetProps {
    ticker: AssetTicker | null;
    onClose: () => void;
    myPlayer: InvestPlayerDoc;
    currentTurn: number;
    seasonTurn: number;
    freeTradingUnlocked: boolean;
    freeTradingPausedForCatchUp: boolean;
    onExecuteTrade: (type: 'buy' | 'sell', ticker: AssetTicker, amountEur: number) => Promise<{ ok: boolean; error?: string }>;
    onLearnTerm: (termId: string) => void;
}

const PRESET_AMOUNTS = [100, 250, 500, 1000];

export function AssetDetailSheet({
    ticker,
    onClose,
    myPlayer,
    currentTurn,
    seasonTurn,
    freeTradingUnlocked,
    freeTradingPausedForCatchUp,
    onExecuteTrade,
    onLearnTerm,
}: AssetDetailSheetProps) {
    const [tradeMode, setTradeMode] = useState<'buy' | 'sell'>('buy');
    const [amountEur, setAmountEur] = useState<number>(250);
    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

    const asset = ticker ? ASSET_MAP[ticker] : null;
    const price = ticker ? getPriceAtTurn(ticker, currentTurn) : 0;
    const chg1 = ticker ? getTurnChangePct(ticker, currentTurn, 1) : 0;
    const chgAll = ticker ? getTurnChangePct(ticker, currentTurn, Math.max(1, currentTurn - 1)) : 0;
    const position = ticker ? myPlayer.holdings[ticker] : undefined;
    const positionValue = position ? round2(position.shares * price) : 0;
    const positionPnl = position ? round2(positionValue - position.shares * position.avgCostEur) : 0;

    const series = useMemo(() => {
        if (!ticker) return [];
        const hist = getVisiblePriceHistory(ticker, currentTurn);
        return hist.map((p, idx) => ({
            label: `Day ${idx + 1}`,
            price: p,
        }));
    }, [ticker, currentTurn]);

    if (!ticker || !asset) return null;

    const up = chgAll >= 0;
    const maxAllowed = tradeMode === 'buy' ? myPlayer.cashEur : positionValue;
    const daysLeft = Math.max(0, FREE_TRADING_UNLOCK_TURN - currentTurn);

    const handleTrade = async () => {
        setSubmitting(true);
        setFeedback(null);
        try {
            const res = await onExecuteTrade(tradeMode, ticker, amountEur);
            if (res.ok) {
                setFeedback({
                    ok: true,
                    msg:
                        tradeMode === 'buy'
                            ? `Bought ${formatEuro(amountEur)} of ${asset.shortName}.`
                            : `Sold ${formatEuro(amountEur)} of ${asset.shortName}.`,
                });
            } else {
                setFeedback({ ok: false, msg: res.error ?? 'Could not complete trade.' });
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal
            isOpen={Boolean(ticker)}
            onClose={() => {
                setFeedback(null);
                onClose();
            }}
            title={asset.name}
            variant="sheet"
        >
            <div className="flex flex-col h-full overflow-hidden">
                {/* Sheet Header */}
                <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-border shrink-0">
                    <div className="flex items-start gap-3 min-w-0">
                        <div
                            className="h-11 w-11 rounded-card flex items-center justify-center text-white text-xs font-bold shrink-0"
                            style={{ backgroundColor: asset.color }}
                        >
                            {asset.ticker.replace('OP-', '').slice(0, 3)}
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-base sm:text-lg font-bold text-ink leading-snug">
                                {asset.name}
                            </h3>
                            <div className="mt-1 flex items-center gap-2 text-xs text-ink-secondary flex-wrap">
                                <Badge variant="brand" className="text-[11px] py-0.5">
                                    {asset.opAccountBadge}
                                </Badge>
                                <RiskDots level={asset.riskLevel} />
                            </div>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-surface-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 transition-colors cursor-pointer"
                        aria-label="Close"
                    >
                        <X className="w-5 h-5 text-ink-secondary" />
                    </button>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto px-5 pt-5 pb-[max(2rem,env(safe-area-inset-bottom))] space-y-4">
                    {/* Price & Delta */}
                    <div>
                        <div className="text-3xl font-bold font-mono tabular-nums text-ink">
                            {formatEuro(price)}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-xs font-mono tabular-nums">
                            <span
                                className={cn(
                                    'inline-flex items-center gap-0.5 font-bold',
                                    chg1 >= 0 ? 'text-income' : 'text-expense',
                                )}
                            >
                                {chg1 >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                                {chg1 >= 0 ? '+' : ''}
                                {chg1.toFixed(1)}% this turn
                            </span>
                            {currentTurn > 1 && (
                                <span className="text-ink-secondary">
                                    · {chgAll >= 0 ? '+' : ''}
                                    {chgAll.toFixed(1)}% since Day 1
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Price History Chart (strictly 0..currentTurn) */}
                    <div className="h-44 w-full rounded-card border border-border bg-surface-subtle/50 p-2">
                        {series.length <= 1 ? (
                            <div className="h-full flex items-center justify-center text-xs text-ink-secondary">
                                Chart fills in as days move forward.
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={series} margin={{ top: 6, right: 6, left: -16, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="assetDetailGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor={up ? '#059669' : '#e2445c'} stopOpacity={0.22} />
                                            <stop offset="100%" stopColor={up ? '#059669' : '#e2445c'} stopOpacity={0.0} />
                                        </linearGradient>
                                    </defs>
                                    <XAxis dataKey="label" hide />
                                    <YAxis
                                        domain={['auto', 'auto']}
                                        tickFormatter={(v) => `€${Math.round(Number(v))}`}
                                        tick={{ fontSize: 10, fill: '#8b93a1' }}
                                        tickLine={false}
                                        axisLine={false}
                                        width={52}
                                    />
                                    <Tooltip
                                        formatter={(v: unknown) => [formatEuro(Number(v ?? 0)), asset.shortName]}
                                        contentStyle={{ borderRadius: 10, borderColor: '#e3e6ec', fontSize: 12 }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="price"
                                        stroke={up ? '#059669' : '#e2445c'}
                                        strokeWidth={2.2}
                                        fill="url(#assetDetailGrad)"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        )}
                    </div>

                    {/* Plain-English Summary + OP Bank Note */}
                    <div className="space-y-2.5">
                        <p className="text-sm leading-relaxed text-ink">{asset.plainSummary}</p>
                        <div className="rounded-control bg-brand-50/70 border border-brand-100 p-3 flex items-start gap-2.5 text-xs text-ink-secondary">
                            <Building2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                            <div>
                                <span className="font-bold text-brand-700">OP Bank: </span>
                                {asset.opBankNote}
                            </div>
                        </div>
                    </div>

                    {/* Key Beginner Stats */}
                    <div className="grid grid-cols-3 gap-2">
                        <div className="rounded-control border border-border bg-surface-subtle/60 p-2.5">
                            <div className="text-[11px] text-ink-secondary">
                                <FinanceTerm id="ter" onLearnTerm={onLearnTerm}>
                                    Annual Fee
                                </FinanceTerm>
                            </div>
                            <div className="mt-0.5 text-sm font-bold font-mono text-ink">
                                {asset.annualFeePct === 0 ? '0% TER' : `${asset.annualFeePct}%`}
                            </div>
                        </div>
                        <div className="rounded-control border border-border bg-surface-subtle/60 p-2.5">
                            <div className="text-[11px] text-ink-secondary">
                                <FinanceTerm id="dividend" onLearnTerm={onLearnTerm}>
                                    Est. Yield
                                </FinanceTerm>
                            </div>
                            <div className="mt-0.5 text-sm font-bold font-mono text-ink">
                                ~{asset.dividendYieldPct.toFixed(1)}%
                            </div>
                        </div>
                        <div className="rounded-control border border-border bg-surface-subtle/60 p-2.5">
                            <div className="text-[11px] text-ink-secondary">Risk Scale</div>
                            <div className="mt-0.5 text-sm font-bold font-mono text-ink">
                                {asset.riskLevel} / 5
                            </div>
                        </div>
                    </div>

                    {/* Related Hebrew + English Term Chips */}
                    <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-0.5 -mx-1 px-1 sm:flex-wrap sm:overflow-visible">
                        {asset.termIds.map((tid) => (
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

                    {/* Your Position Card (Public.com style) */}
                    {position && position.shares > 0.0001 && (
                        <div className="rounded-card border border-border bg-surface-subtle/70 p-3.5">
                            <div className="text-xs font-bold uppercase tracking-wider text-ink-secondary mb-2">
                                Your Position
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-xs">
                                <div>
                                    <div className="text-ink-secondary">Value</div>
                                    <div className="font-bold font-mono text-ink text-sm">{formatEuro(positionValue)}</div>
                                </div>
                                <div>
                                    <div className="text-ink-secondary">Units</div>
                                    <div className="font-bold font-mono text-ink text-sm">{position.shares.toFixed(2)}</div>
                                </div>
                                <div>
                                    <div className="text-ink-secondary">P&amp;L</div>
                                    <div
                                        className={cn(
                                            'font-bold font-mono text-sm',
                                            positionPnl >= 0 ? 'text-income' : 'text-expense',
                                        )}
                                    >
                                        {positionPnl >= 0 ? '+' : ''}
                                        {formatEuro(positionPnl)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Free Trading Trade Ticket (Cash App + Fidelity style, unlocked Day 30) */}
                    {freeTradingUnlocked ? (
                        <div className="rounded-card border border-border-strong bg-white p-4 space-y-3 shadow-card">
                            <div className="flex items-center justify-between gap-2">
                                <div className="inline-flex rounded-control bg-surface-inset p-0.5">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setTradeMode('buy');
                                            setFeedback(null);
                                        }}
                                        className={cn(
                                            'rounded-[6px] px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                                            tradeMode === 'buy'
                                                ? 'bg-brand-500 text-white shadow-card'
                                                : 'text-ink-secondary hover:text-ink',
                                        )}
                                    >
                                        Buy
                                    </button>
                                    <button
                                        type="button"
                                        disabled={positionValue < 1}
                                        onClick={() => {
                                            setTradeMode('sell');
                                            setAmountEur(Math.min(250, positionValue));
                                            setFeedback(null);
                                        }}
                                        className={cn(
                                            'rounded-[6px] px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-40',
                                            tradeMode === 'sell'
                                                ? 'bg-danger-500 text-white shadow-card'
                                                : 'text-ink-secondary hover:text-ink',
                                        )}
                                    >
                                        Sell
                                    </button>
                                </div>
                                <span className="text-xs text-ink-secondary font-mono">
                                    {tradeMode === 'buy'
                                        ? `Cash: ${formatEuro(myPlayer.cashEur)}`
                                        : `Owned: ${formatEuro(positionValue)}`}
                                </span>
                            </div>

                            {/* Cash App Preset € Chips */}
                            <div className="grid grid-cols-5 gap-1.5">
                                {PRESET_AMOUNTS.map((preset) => (
                                    <button
                                        key={preset}
                                        type="button"
                                        onClick={() => setAmountEur(Math.min(preset, maxAllowed))}
                                        className={cn(
                                            'rounded-control border py-2 text-xs font-bold font-mono transition-colors cursor-pointer',
                                            Math.abs(amountEur - preset) < 0.01
                                                ? 'border-brand-500 bg-brand-50 text-brand-700'
                                                : 'border-border bg-surface-subtle text-ink hover:border-border-strong',
                                        )}
                                    >
                                        €{preset}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    onClick={() => setAmountEur(round2(maxAllowed))}
                                    className="rounded-control border border-border bg-surface-subtle py-2 text-xs font-bold text-ink hover:border-border-strong cursor-pointer"
                                >
                                    Max
                                </button>
                            </div>

                            <div className="flex items-center justify-between gap-2.5">
                                <div className="flex h-11 items-center gap-1.5 rounded-control border border-border bg-surface-subtle px-3 flex-1 min-w-0">
                                    <span className="text-sm font-bold text-ink-secondary">€</span>
                                    <input
                                        type="number"
                                        min={1}
                                        max={Math.max(1, Math.floor(maxAllowed))}
                                        value={amountEur || ''}
                                        onChange={(e) => setAmountEur(Math.max(0, Number(e.target.value)))}
                                        aria-label="Trade amount in euros"
                                        className="w-full min-w-0 bg-transparent text-sm font-bold font-mono text-ink focus:outline-none"
                                    />
                                </div>
                                <Button
                                    onClick={handleTrade}
                                    disabled={submitting || amountEur < 1 || amountEur > maxAllowed + 0.01}
                                    variant={tradeMode === 'buy' ? 'primary' : 'danger'}
                                    className="shrink-0 px-5"
                                >
                                    {submitting
                                        ? 'Executing...'
                                        : `${tradeMode === 'buy' ? 'Buy' : 'Sell'} €${Math.round(Math.min(amountEur, maxAllowed))}`}
                                </Button>
                            </div>

                            {feedback && (
                                <p
                                    className={cn(
                                        'text-xs font-semibold rounded-control px-3 py-2',
                                        feedback.ok ? 'bg-success-50 text-success-700' : 'bg-danger-50 text-danger-700',
                                    )}
                                >
                                    {feedback.msg}
                                </p>
                            )}
                        </div>
                    ) : freeTradingPausedForCatchUp ? (
                        <div className="rounded-card border border-warning-600/30 bg-warning-50/80 p-3.5 flex items-center gap-3 text-xs">
                            <Lock className="w-4 h-4 text-warning-600 shrink-0" />
                            <span className="text-ink-secondary">
                                Free trading is paused while catching up. Finish catching up to <strong>Day {seasonTurn}</strong> to resume free trades.
                            </span>
                        </div>
                    ) : (
                        <div className="rounded-card border border-brand-200 bg-brand-50/50 p-3.5 flex items-center gap-3 text-xs">
                            <Lock className="w-4 h-4 text-brand-600 shrink-0" />
                            <span className="text-ink-secondary">
                                Free trading opens on <strong>Day {FREE_TRADING_UNLOCK_TURN}</strong> ({daysLeft} left). Invest from the <strong>Today</strong> tab until then.
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </Modal>
    );
}
