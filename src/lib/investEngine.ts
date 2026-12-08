import { MARKET_PRICES_EUR, TOTAL_TURNS, TURN_DATES } from '@/data/invest/marketHistory';
import type { AssetTicker } from '@/data/invest/marketHistory';
import type {
    ExecutedTrade,
    HoldingPosition,
    InvestPlayerDoc,
    InvestPlayerId,
    InvestSeasonDoc,
    PortfolioSnapshot,
    ScenarioChoice,
} from '@/types/invest';

export const STARTING_CASH_EUR = 5000;
export const PAYDAY_INTERVAL_TURNS = 3; // ~1 historical month (3 turns * ~1.5 weeks)
export const PAYDAY_AMOUNT_EUR = 500;
export const DAILY_CHOICE_MAX_EUR = 1000;
export const FREE_TRADING_UNLOCK_TURN = 30;

export function isPaydayTurn(turn: number): boolean {
    const t = clampTurn(turn);
    return t > 1 && (t - 1) % PAYDAY_INTERVAL_TURNS === 0;
}

export function countPaydaysUpToTurn(turn: number): number {
    const t = clampTurn(turn);
    return Math.floor(Math.max(0, t - 1) / PAYDAY_INTERVAL_TURNS);
}

export function getNextPaydayTurn(turn: number): number | null {
    const t = clampTurn(turn);
    const nextPaydayIndex = countPaydaysUpToTurn(t) + 1;
    const nextTurn = 1 + nextPaydayIndex * PAYDAY_INTERVAL_TURNS;
    return nextTurn <= TOTAL_TURNS ? nextTurn : null;
}

export function getTotalContributedAtTurn(turn: number): number {
    return STARTING_CASH_EUR + countPaydaysUpToTurn(turn) * PAYDAY_AMOUNT_EUR;
}

/**
 * Pure, idempotent payday credit.
 * Credits any due +€500 monthly paydays up to `currentTurn` and fills intermediate history
 * snapshots accurately (each gap turn only sees paydays due on or before that turn).
 */
export function creditDuePaydays(
    player: InvestPlayerDoc,
    currentTurn: number,
): { player: InvestPlayerDoc; creditedEur: number; paydaysCredited: number } {
    const t = clampTurn(currentTurn);
    const prevPaydayTurn = clampTurn(player.lastPaydayTurn ?? 1);

    // Never regress or double-credit if a player already has paydays credited for a later turn
    if (prevPaydayTurn >= t && player.totalContributedEur !== undefined) {
        return { player, creditedEur: 0, paydaysCredited: 0 };
    }

    const dueCount = countPaydaysUpToTurn(t);
    const prevCount = countPaydaysUpToTurn(prevPaydayTurn);
    const paydaysCredited = Math.max(0, dueCount - prevCount);
    const expectedContributed = getTotalContributedAtTurn(t);

    if (
        paydaysCredited === 0 &&
        player.totalContributedEur === expectedContributed &&
        prevPaydayTurn >= t
    ) {
        return { player, creditedEur: 0, paydaysCredited: 0 };
    }

    const creditedEur = paydaysCredited * PAYDAY_AMOUNT_EUR;
    const baseCashBeforeCredit = round2(player.cashEur);
    const nextCash = round2(baseCashBeforeCredit + creditedEur);

    const byTurn = new Map<number, PortfolioSnapshot>();
    for (const snap of player.history ?? []) {
        if (snap.turn <= t) {
            byTurn.set(snap.turn, snap);
        }
    }
    const lastRecorded = Math.max(0, ...Array.from(byTurn.keys()));
    // Fill only turns strictly after lastRecorded so prior historical snapshots stay untouched
    const startK = lastRecorded === 0 ? 1 : lastRecorded + 1;
    for (let k = startK; k <= t; k++) {
        const paydaysByK = Math.max(0, countPaydaysUpToTurn(k) - prevCount);
        const cashAtK = round2(baseCashBeforeCredit + paydaysByK * PAYDAY_AMOUNT_EUR);
        const invAtK = computeHoldingsValue(player.holdings, k);
        byTurn.set(k, {
            turn: k,
            cashEur: cashAtK,
            investedEur: invAtK,
            totalEur: round2(cashAtK + invAtK),
        });
    }
    if (lastRecorded >= t && creditedEur > 0) {
        const invAtT = computeHoldingsValue(player.holdings, t);
        byTurn.set(t, {
            turn: t,
            cashEur: nextCash,
            investedEur: invAtT,
            totalEur: round2(nextCash + invAtT),
        });
    }

    const history = Array.from(byTurn.values()).sort((a, b) => a.turn - b.turn);
    return {
        player: {
            ...player,
            cashEur: nextCash,
            totalContributedEur: expectedContributed,
            lastPaydayTurn: Math.max(prevPaydayTurn, t),
            history,
        },
        creditedEur,
        paydaysCredited,
    };
}

/** Find the player's largest holding eligible to sell to fund a swap buy. */
export function getLargestSwapSource(
    player: InvestPlayerDoc,
    turn: number,
    excludeTickers: Array<AssetTicker | undefined> = [],
): { ticker: AssetTicker; valueEur: number } | null {
    const excluded = new Set(excludeTickers.filter(Boolean));
    const ranked = (Object.entries(player.holdings) as Array<[AssetTicker, HoldingPosition | undefined]>)
        .filter(([t, pos]) => pos && pos.shares > 0.0001 && !excluded.has(t))
        .map(([ticker, pos]) => ({
            ticker,
            valueEur: round2(pos!.shares * getPriceAtTurn(ticker, turn)),
        }))
        .filter((r) => r.valueEur >= 10)
        .sort((a, b) => b.valueEur - a.valueEur);

    return ranked[0] ?? null;
}

export function clampTurn(turn: number): number {
    return Math.max(1, Math.min(TOTAL_TURNS, Math.floor(turn)));
}

/** Safe price accessor — strictly indexed at the requested turn (1-based). */
export function getPriceAtTurn(ticker: AssetTicker, turn: number): number {
    const idx = clampTurn(turn) - 1;
    return MARKET_PRICES_EUR[ticker][idx];
}

/** Price history strictly sliced up to currentTurn (zero future leakage). */
export function getVisiblePriceHistory(ticker: AssetTicker, currentTurn: number): number[] {
    const end = clampTurn(currentTurn);
    return MARKET_PRICES_EUR[ticker].slice(0, end);
}

/** Percentage change between two turns (defaults to 1-turn change). */
export function getTurnChangePct(ticker: AssetTicker, turn: number, lookbackTurns = 1): number {
    const t = clampTurn(turn);
    const prev = Math.max(1, t - lookbackTurns);
    const pNow = getPriceAtTurn(ticker, t);
    const pPrev = getPriceAtTurn(ticker, prev);
    if (!pPrev) return 0;
    return ((pNow - pPrev) / pPrev) * 100;
}

/** Format hidden historical date ONLY for resolved turns ("Flashback"). */
export function formatFlashbackDate(turn: number): string {
    const iso = TURN_DATES[clampTurn(turn) - 1];
    const [y, m] = iso.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1, 1));
    return d.toLocaleDateString('en-IE', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** Map 360 turns into 6 story chapters (~60 turns each). */
export function getChapterInfo(turn: number): { chapter: number; title: string } {
    const t = clampTurn(turn);
    if (t <= 30) return { chapter: 1, title: 'Month 1 Basics' };
    if (t <= 90) return { chapter: 2, title: 'Steady Growth' };
    if (t <= 145) return { chapter: 3, title: 'Shifting Markets' };
    if (t <= 215) return { chapter: 4, title: 'Crash & Recovery' };
    if (t <= 280) return { chapter: 5, title: 'Inflation & Rates' };
    return { chapter: 6, title: 'Modern Cycle' };
}

/** Compute current unlocked season turn from season startDate + manualAdvanceOffset (couch mode). */
export function computeCurrentTurn(season: InvestSeasonDoc, todayIso: string): number {
    const start = new Date(season.startDate + 'T00:00:00');
    const today = new Date(todayIso + 'T00:00:00');
    const diffMs = today.getTime() - start.getTime();
    const daysElapsed = Number.isNaN(diffMs) ? 0 : Math.max(0, Math.floor(diffMs / 86_400_000));
    return clampTurn(1 + daysElapsed + (season.manualAdvanceOffset ?? 0));
}

/**
 * Compute a player's personal active turn (fog-of-war catch-up):
 * strictly plays missed days sequentially from lastCompletedTurn + 1 up to seasonTurn.
 */
export function computePlayerActiveTurn(player: InvestPlayerDoc, seasonTurn: number): number {
    const maxTurn = clampTurn(seasonTurn);
    const nextTurn = (player.lastCompletedTurn ?? 0) + 1;
    return clampTurn(Math.min(maxTurn, nextTurn));
}

export function isFreeTradingUnlocked(currentTurn: number, unlockTurn = FREE_TRADING_UNLOCK_TURN): boolean {
    return currentTurn >= unlockTurn;
}

export function computeHoldingsValue(
    holdings: Partial<Record<AssetTicker, HoldingPosition>>,
    turn: number,
): number {
    let total = 0;
    for (const [ticker, pos] of Object.entries(holdings) as Array<[AssetTicker, HoldingPosition | undefined]>) {
        if (!pos || pos.shares <= 0.000001) continue;
        total += pos.shares * getPriceAtTurn(ticker, turn);
    }
    return round2(total);
}

export function computePortfolioSummary(
    player: InvestPlayerDoc,
    turn: number,
    options?: { preferHistoricalSnapshot?: boolean },
) {
    const t = clampTurn(turn);

    // When viewing a historical turn while catching up (e.g., partner is already on a later turn
    // or has already opened a later payday turn), use their recorded snapshot at `t` so future
    // trades and paydays never leak into past turns.
    const playerFurthestTurn = options?.preferHistoricalSnapshot
        ? Math.max(player.lastCompletedTurn ?? 0, player.lastPaydayTurn ?? 1)
        : (player.lastCompletedTurn ?? 0);

    if (t < playerFurthestTurn) {
        const snap = player.history?.find((h) => h.turn === t);
        if (snap) {
            const cashEur = round2(snap.cashEur);
            const investedEur = round2(snap.investedEur);
            const totalEur = round2(snap.totalEur);
            const contributedEur = round2(getTotalContributedAtTurn(t));
            const totalReturnEur = round2(totalEur - contributedEur);
            const totalReturnPct = contributedEur > 0 ? (totalReturnEur / contributedEur) * 100 : 0;

            const prevSnap = t > 1 ? player.history?.find((h) => h.turn === t - 1) : undefined;
            const paydayAdj = isPaydayTurn(t) ? PAYDAY_AMOUNT_EUR : 0;
            const prevTotal = prevSnap ? round2(prevSnap.totalEur) : totalEur;
            const turnDeltaEur = t > 1 && prevSnap ? round2(totalEur - paydayAdj - prevTotal) : 0;
            const turnDeltaPct = prevTotal > 0 ? (turnDeltaEur / prevTotal) * 100 : 0;

            return {
                cashEur,
                investedEur,
                totalEur,
                contributedEur,
                totalReturnEur,
                totalReturnPct,
                turnDeltaEur,
                turnDeltaPct,
            };
        }
    }

    const investedEur = computeHoldingsValue(player.holdings, t);
    const cashEur = round2(player.cashEur);
    const totalEur = round2(cashEur + investedEur);
    const contributedEur = round2(player.totalContributedEur ?? getTotalContributedAtTurn(t));
    const totalReturnEur = round2(totalEur - contributedEur);
    const totalReturnPct = contributedEur > 0 ? (totalReturnEur / contributedEur) * 100 : 0;

    // 1-turn delta vs previous turn valuation
    const prevTurn = Math.max(1, t - 1);
    const prevInvested = computeHoldingsValue(player.holdings, prevTurn);
    const prevTotal = round2(cashEur + prevInvested);
    const turnDeltaEur = t > 1 ? round2(totalEur - prevTotal) : 0;
    const turnDeltaPct = prevTotal > 0 ? (turnDeltaEur / prevTotal) * 100 : 0;

    return {
        cashEur,
        investedEur,
        totalEur,
        contributedEur,
        totalReturnEur,
        totalReturnPct,
        turnDeltaEur,
        turnDeltaPct,
    };
}

export function createInitialPlayer(playerId: InvestPlayerId): InvestPlayerDoc {
    return {
        playerId,
        cashEur: STARTING_CASH_EUR,
        totalContributedEur: STARTING_CASH_EUR,
        lastPaydayTurn: 1,
        holdings: {},
        history: [{ turn: 1, totalEur: STARTING_CASH_EUR, cashEur: STARTING_CASH_EUR, investedEur: 0 }],
        streak: 0,
        lastCompletedTurn: 0,
        learnedTerms: [],
        ftueCompleted: false,
        freeTradeCelebrated: false,
        recentTrades: [],
    };
}

export function executeBuy(
    player: InvestPlayerDoc,
    ticker: AssetTicker,
    amountEur: number,
    turn: number,
    source: 'daily-choice' | 'free-trade',
): { player: InvestPlayerDoc; trade: ExecutedTrade | null; error?: string } {
    const spend = round2(Math.min(amountEur, player.cashEur));
    if (spend < 1) {
        return { player, trade: null, error: 'Not enough available cash for this purchase.' };
    }
    const price = getPriceAtTurn(ticker, turn);
    const sharesBought = spend / price;
    const existing = player.holdings[ticker];
    const prevShares = existing?.shares ?? 0;
    const prevCostBasis = prevShares * (existing?.avgCostEur ?? price);
    const newShares = prevShares + sharesBought;
    const newAvgCost = (prevCostBasis + spend) / newShares;

    const trade: ExecutedTrade = {
        type: 'buy',
        ticker,
        amountEur: spend,
        shares: round6(sharesBought),
        priceEur: price,
        source,
        timestamp: new Date().toISOString(),
    };

    const nextHoldings: Partial<Record<AssetTicker, HoldingPosition>> = {
        ...player.holdings,
        [ticker]: {
            shares: round6(newShares),
            avgCostEur: round2(newAvgCost),
        },
    };

    const nextCash = round2(Math.max(0, player.cashEur - spend));
    const updated: InvestPlayerDoc = {
        ...player,
        cashEur: nextCash,
        holdings: nextHoldings,
        recentTrades: [trade, ...(player.recentTrades ?? [])].slice(0, 40),
    };
    return { player: syncHistorySnapshot(updated, turn), trade };
}

export function executeSell(
    player: InvestPlayerDoc,
    ticker: AssetTicker,
    amountEur: number,
    turn: number,
    source: 'daily-choice' | 'free-trade',
): { player: InvestPlayerDoc; trade: ExecutedTrade | null; error?: string } {
    const pos = player.holdings[ticker];
    if (!pos || pos.shares <= 0.000001) {
        return { player, trade: null, error: `You don't own any ${ticker} to sell.` };
    }
    const price = getPriceAtTurn(ticker, turn);
    const maxValue = pos.shares * price;
    const sellValue = round2(Math.min(amountEur, maxValue));
    if (sellValue < 1) {
        return { player, trade: null, error: 'Minimum sell amount is €1.' };
    }
    const sharesSold = Math.min(pos.shares, sellValue / price);
    const remainingShares = pos.shares - sharesSold;

    const nextHoldings = { ...player.holdings };
    if (remainingShares < 0.0001) {
        delete nextHoldings[ticker];
    } else {
        nextHoldings[ticker] = {
            shares: round6(remainingShares),
            avgCostEur: pos.avgCostEur,
        };
    }

    const trade: ExecutedTrade = {
        type: 'sell',
        ticker,
        amountEur: sellValue,
        shares: round6(sharesSold),
        priceEur: price,
        source,
        timestamp: new Date().toISOString(),
    };

    const nextCash = round2(player.cashEur + sellValue);
    const updated: InvestPlayerDoc = {
        ...player,
        cashEur: nextCash,
        holdings: nextHoldings,
        recentTrades: [trade, ...(player.recentTrades ?? [])].slice(0, 40),
    };
    return { player: syncHistorySnapshot(updated, turn), trade };
}

/** Apply a Daily Scenario Choice cleanly (buy, split buy, low-cash swap buy, sell, rebalance, or hold). */
export function applyScenarioChoice(
    player: InvestPlayerDoc,
    choice: ScenarioChoice,
    customAmountEur: number | undefined,
    turn: number,
    options?: { fundBySwap?: boolean },
): { player: InvestPlayerDoc; trades: ExecutedTrade[]; executedEur: number } {
    let working = creditDuePaydays(player, turn).player;
    const trades: ExecutedTrade[] = [];
    let executedEur = 0;

    if (choice.actionType === 'buy' && choice.primaryTicker) {
        const desired = round2(Math.min(DAILY_CHOICE_MAX_EUR, customAmountEur ?? choice.defaultAmountEur ?? 500));

        // Zero-cash rescue: optionally trim largest unrelated holding to fund the desired buy
        if (options?.fundBySwap && working.cashEur < desired) {
            const swapSource = getLargestSwapSource(working, turn, [
                choice.primaryTicker,
                choice.secondaryTicker,
            ]);
            if (swapSource) {
                const shortfall = round2(desired - working.cashEur);
                const sellAmt = round2(Math.min(shortfall, swapSource.valueEur));
                if (sellAmt >= 1) {
                    const sold = executeSell(working, swapSource.ticker, sellAmt, turn, 'daily-choice');
                    working = sold.player;
                    if (sold.trade) {
                        trades.push(sold.trade);
                    }
                }
            }
        }

        if (choice.secondaryTicker) {
            const half = round2(Math.min(desired, working.cashEur) / 2);
            const r1 = executeBuy(working, choice.primaryTicker, half, turn, 'daily-choice');
            working = r1.player;
            if (r1.trade) {
                trades.push(r1.trade);
                executedEur += r1.trade.amountEur;
            }
            const r2 = executeBuy(working, choice.secondaryTicker, half, turn, 'daily-choice');
            working = r2.player;
            if (r2.trade) {
                trades.push(r2.trade);
                executedEur += r2.trade.amountEur;
            }
        } else {
            const res = executeBuy(working, choice.primaryTicker, desired, turn, 'daily-choice');
            working = res.player;
            if (res.trade) {
                trades.push(res.trade);
                executedEur += res.trade.amountEur;
            }
        }
    } else if (choice.actionType === 'sell') {
        const fraction = choice.sellFraction ?? 0.5;
        if (choice.primaryTicker && working.holdings[choice.primaryTicker]) {
            const val = working.holdings[choice.primaryTicker]!.shares * getPriceAtTurn(choice.primaryTicker, turn);
            const res = executeSell(working, choice.primaryTicker, round2(val * fraction), turn, 'daily-choice');
            working = res.player;
            if (res.trade) {
                trades.push(res.trade);
                executedEur += res.trade.amountEur;
            }
        } else {
            // Trim largest holding or all holdings proportionally if no specific ticker owned
            const owned = (Object.entries(working.holdings) as Array<[AssetTicker, HoldingPosition | undefined]>)
                .filter(([, p]) => p && p.shares > 0.0001);
            for (const [ticker, pos] of owned) {
                const val = pos!.shares * getPriceAtTurn(ticker, turn);
                const res = executeSell(working, ticker, round2(val * fraction), turn, 'daily-choice');
                working = res.player;
                if (res.trade) {
                    trades.push(res.trade);
                    executedEur += res.trade.amountEur;
                }
            }
        }
    } else if (choice.actionType === 'rebalance') {
        const fraction = choice.sellFraction ?? 0.35;
        const target = choice.secondaryTicker ?? 'OP-WORLD';
        // Find specified source ticker or the player's largest equity holding
        let sourceTicker = choice.primaryTicker;
        if (!sourceTicker || !working.holdings[sourceTicker]) {
            const ranked = (Object.entries(working.holdings) as Array<[AssetTicker, HoldingPosition | undefined]>)
                .filter(([t, p]) => p && p.shares > 0.0001 && t !== target)
                .map(([t, p]) => ({ ticker: t, val: p!.shares * getPriceAtTurn(t, turn) }))
                .sort((a, b) => b.val - a.val);
            sourceTicker = ranked[0]?.ticker;
        }
        if (sourceTicker && working.holdings[sourceTicker]) {
            const val = working.holdings[sourceTicker]!.shares * getPriceAtTurn(sourceTicker, turn);
            const trimEur = round2(val * fraction);
            const sold = executeSell(working, sourceTicker, trimEur, turn, 'daily-choice');
            working = sold.player;
            if (sold.trade) {
                trades.push(sold.trade);
                const bought = executeBuy(working, target, sold.trade.amountEur, turn, 'daily-choice');
                working = bought.player;
                if (bought.trade) {
                    trades.push(bought.trade);
                    executedEur = bought.trade.amountEur;
                }
            }
        } else if (working.cashEur >= 100) {
            // If they didn't own the source yet, invest modestly into the target fund
            const fallback = round2(Math.min(choice.defaultAmountEur ?? 500, working.cashEur));
            const bought = executeBuy(working, target, fallback, turn, 'daily-choice');
            working = bought.player;
            if (bought.trade) {
                trades.push(bought.trade);
                executedEur = bought.trade.amountEur;
            }
        }
    }

    // Update streak & learned terms
    const isConsecutive = working.lastCompletedTurn === turn - 1 || working.lastCompletedTurn === 0;
    const nextStreak = working.lastCompletedTurn === turn ? working.streak : isConsecutive ? working.streak + 1 : 1;
    const mergedTerms = Array.from(new Set([...(working.learnedTerms ?? []), ...choice.termIds]));

    const finalized = syncHistorySnapshot(
        {
            ...working,
            streak: nextStreak,
            lastCompletedTurn: Math.max(working.lastCompletedTurn, turn),
            learnedTerms: mergedTerms,
        },
        turn,
    );

    return { player: finalized, trades, executedEur: round2(executedEur) };
}

/**
 * Ensure player's history contains an up-to-date snapshot for every turn up to currentTurn
 * without overwriting already-recorded earlier turns' holdings/cash.
 */
export function syncHistorySnapshot(player: InvestPlayerDoc, currentTurn: number): InvestPlayerDoc {
    const t = clampTurn(currentTurn);
    const byTurn = new Map<number, PortfolioSnapshot>();
    for (const snap of player.history ?? []) {
        if (snap.turn <= t) {
            byTurn.set(snap.turn, snap);
        }
    }
    const highestExisting = Math.max(0, ...Array.from(byTurn.keys()));
    // Fill any missing turns strictly between highestExisting and t (never overwrite earlier turns)
    const startK = highestExisting === 0 ? 1 : highestExisting + 1;
    for (let k = startK; k < t; k++) {
        const inv = computeHoldingsValue(player.holdings, k);
        byTurn.set(k, {
            turn: k,
            cashEur: round2(player.cashEur),
            investedEur: inv,
            totalEur: round2(player.cashEur + inv),
        });
    }
    // Always write/refresh the snapshot for the active turn t itself
    const invAtT = computeHoldingsValue(player.holdings, t);
    byTurn.set(t, {
        turn: t,
        cashEur: round2(player.cashEur),
        investedEur: invAtT,
        totalEur: round2(player.cashEur + invAtT),
    });
    const history = Array.from(byTurn.values()).sort((a, b) => a.turn - b.turn);
    return { ...player, history };
}

/**
 * Build apples-to-apples benchmark series for S&P 500 (OP-America) up to currentTurn:
 * starts with €5,000 on Day 1 and invests the exact same +€500 Payday every 3 turns.
 */
export function buildBenchmarkCurve(
    currentTurn: number,
    ticker: AssetTicker = 'OP-AMERICA',
): Array<{ turn: number; valueEur: number }> {
    const end = clampTurn(currentTurn);
    let shares = STARTING_CASH_EUR / getPriceAtTurn(ticker, 1);
    const out: Array<{ turn: number; valueEur: number }> = [];
    for (let t = 1; t <= end; t++) {
        const price = getPriceAtTurn(ticker, t);
        if (isPaydayTurn(t)) {
            shares += PAYDAY_AMOUNT_EUR / price;
        }
        out.push({
            turn: t,
            valueEur: round2(shares * price),
        });
    }
    return out;
}

export function round2(n: number): number {
    return Math.round(n * 100) / 100;
}

function round6(n: number): number {
    return Math.round(n * 1_000_000) / 1_000_000;
}
