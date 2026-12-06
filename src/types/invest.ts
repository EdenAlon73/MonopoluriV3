import type { AssetTicker } from '@/data/invest/marketHistory';
import type { UserType } from '@/contexts/UserContext';

export type InvestPlayerId = UserType; // 'eden' | 'sivan'

export type ScenarioArchetype =
    | 'company-showdown'
    | 'dip-panic-check'
    | 'rebalance-winner'
    | 'op-finland-lesson'
    | 'earnings-roulette'
    | 'dividend-compounding';

export type ChoiceActionType = 'buy' | 'sell' | 'rebalance' | 'hold';

/** Pedagogical process quality rating — separated cleanly from short-term market luck! */
export type ProcessRating = 'prudent' | 'balanced' | 'speculative' | 'trap';

export interface ScenarioChoice {
    id: string;
    label: string;
    shortLabel: string;
    description: string;
    actionType: ChoiceActionType;
    /** Primary asset bought or sold */
    primaryTicker?: AssetTicker;
    /** Optional secondary asset for split buys or rebalancing target */
    secondaryTicker?: AssetTicker;
    /** Default EUR amount if buy/rebalance, or percentage of holding (0..1) if sell */
    defaultAmountEur?: number;
    /** Allow user to pick custom EUR amount via preset chips */
    allowAmountSelect?: boolean;
    /** For sell/rebalance actions: fraction of holding (e.g., 0.35 = 35% of position or 1 = all) */
    sellFraction?: number;
    /** Visual risk badge 1-5 shown before choosing */
    riskLevel: 1 | 2 | 3 | 4 | 5;
    /** Hidden until resolution — teaches Process vs. Luck! */
    processRating: ProcessRating;
    /** Brief feedback shown after the turn resolves */
    processNote: string;
    /** Glossary terms introduced by this choice */
    termIds: string[];
}

export interface TurnScenario {
    turn: number; // 1-based (1..360)
    chapter: number; // 1..6
    chapterTitle: string;
    archetype: ScenarioArchetype;
    /** Short punchy title shown during active turn (NO real calendar year!) */
    headline: string;
    /** 2-3 short plain-English bullets giving context */
    briefBullets: string[];
    /** 3 actionable choices */
    choices: [ScenarioChoice, ScenarioChoice, ScenarioChoice];
    /** Highlighted tickers to show mini-cards for during today's brief */
    featuredTickers: AssetTicker[];
    /** Glossary term ids surfaced in this turn */
    termIds: string[];
    /** Revealed ONLY after turn resolves ("Yesterday's Result") */
    flashback: {
        realPeriodLabel: string; // e.g., "March 2020"
        whatHappened: string;
    };
    /** Concise investing wisdom + everyday analogy revealed on resolution */
    pearlOfWisdom: {
        title: string;
        lesson: string;
        analogy: string;
    };
}

export interface HoldingPosition {
    shares: number;
    avgCostEur: number;
}

export interface PortfolioSnapshot {
    turn: number;
    totalEur: number;
    cashEur: number;
    investedEur: number;
}

export interface ExecutedTrade {
    type: 'buy' | 'sell';
    ticker: AssetTicker;
    amountEur: number;
    shares: number;
    priceEur: number;
    source: 'daily-choice' | 'free-trade';
    timestamp: string;
}

export interface InvestSeasonDoc {
    id: string;
    startDate: string; // YYYY-MM-DD local date when Season 1 started
    /** Extra turns unlocked via "Next Turn Together" couch mode */
    manualAdvanceOffset: number;
    totalTurns: number;
    freeTradingUnlockTurn: number; // 30
    status: 'active' | 'completed';
    /** Tracks which turn each player voted to fast-forward together */
    nextTurnVote: {
        eden?: number;
        sivan?: number;
    };
}

export interface InvestPlayerDoc {
    playerId: InvestPlayerId;
    cashEur: number;
    /** Cumulative cash contributed (starting €5,000 + credited €500 paydays) for honest return math */
    totalContributedEur?: number;
    /** Highest turn already credited for periodic paydays (starts at 1) */
    lastPaydayTurn?: number;
    holdings: Partial<Record<AssetTicker, HoldingPosition>>;
    history: PortfolioSnapshot[];
    streak: number;
    lastCompletedTurn: number;
    learnedTerms: string[];
    ftueCompleted: boolean;
    freeTradeCelebrated: boolean;
    recentTrades: ExecutedTrade[];
}

export interface TurnDecisionDoc {
    id: string;
    seasonId: string;
    turn: number;
    playerId: InvestPlayerId;
    choiceId: string;
    choiceLabel: string;
    actionType: ChoiceActionType;
    amountEur: number;
    tradesExecuted: ExecutedTrade[];
    /** Snapshot of total portfolio value at submission time (used to compute 1-turn outcome) */
    portfolioBeforeEur: number;
    submittedAt: string;
}
