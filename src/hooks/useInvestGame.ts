"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    collection,
    doc,
    onSnapshot,
    query,
    setDoc,
    where,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useUser } from '@/contexts/UserContext';
import { USER_PROFILES, userTypeFromEmail } from '@/lib/owners';
import { DEV_AUTH_BYPASS } from '@/lib/devMock';
import { toLocalIsoDate } from '@/lib/datePolicy';
import { AssetTicker, TOTAL_TURNS } from '@/data/invest/marketHistory';
import { getScenarioForTurn } from '@/data/invest/scenarios';
import {
    applyScenarioChoice,
    computeCurrentTurn,
    computePortfolioSummary,
    createInitialPlayer,
    creditDuePaydays,
    executeBuy,
    executeSell,
    FREE_TRADING_UNLOCK_TURN,
    isFreeTradingUnlocked,
} from '@/lib/investEngine';
import {
    InvestPlayerDoc,
    InvestPlayerId,
    InvestSeasonDoc,
    ScenarioChoice,
    TurnDecisionDoc,
} from '@/types/invest';

const SEASON_ID = 'season-1';
const DEV_STORAGE_KEY = 'monopoluri-invest-dev-v1';

interface DevInvestStore {
    season: InvestSeasonDoc;
    players: Record<InvestPlayerId, InvestPlayerDoc>;
    decisions: Record<string, TurnDecisionDoc>;
}

function createInitialSeason(): InvestSeasonDoc {
    return {
        id: SEASON_ID,
        startDate: toLocalIsoDate(new Date()),
        manualAdvanceOffset: 0,
        totalTurns: TOTAL_TURNS,
        freeTradingUnlockTurn: FREE_TRADING_UNLOCK_TURN,
        status: 'active',
        nextTurnVote: {},
    };
}

function loadDevStore(): DevInvestStore {
    const fallback: DevInvestStore = {
        season: createInitialSeason(),
        players: {
            eden: createInitialPlayer('eden'),
            sivan: createInitialPlayer('sivan'),
        },
        decisions: {},
    };
    if (typeof window === 'undefined') return fallback;
    try {
        const raw = window.localStorage.getItem(DEV_STORAGE_KEY);
        if (!raw) return fallback;
        return JSON.parse(raw) as DevInvestStore;
    } catch {
        return fallback;
    }
}

function saveDevStore(store: DevInvestStore) {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(DEV_STORAGE_KEY, JSON.stringify(store));
    } catch {
        // Ignore storage quota errors in local dev
    }
}

export function useInvestGame() {
    const { currentUser, loading: userLoading } = useUser();
    const myPlayerId: InvestPlayerId = useMemo(
        () => userTypeFromEmail(currentUser?.email),
        [currentUser?.email],
    );
    const partnerPlayerId: InvestPlayerId = myPlayerId === 'eden' ? 'sivan' : 'eden';

    const [season, setSeason] = useState<InvestSeasonDoc>(() => createInitialSeason());
    const [players, setPlayers] = useState<Record<InvestPlayerId, InvestPlayerDoc>>(() => ({
        eden: createInitialPlayer('eden'),
        sivan: createInitialPlayer('sivan'),
    }));
    const [decisions, setDecisions] = useState<Record<string, TurnDecisionDoc>>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (DEV_AUTH_BYPASS) {
            queueMicrotask(() => {
                const stored = loadDevStore();
                setSeason(stored.season);
                setPlayers(stored.players);
                setDecisions(stored.decisions);
                setLoading(false);
            });
            return;
        }
        if (userLoading) return;
        if (!currentUser) {
            queueMicrotask(() => setLoading(false));
            return;
        }

        const seasonRef = doc(db, 'investSeasons', SEASON_ID);
        const edenRef = doc(db, 'investPlayers', `${SEASON_ID}_eden`);
        const sivanRef = doc(db, 'investPlayers', `${SEASON_ID}_sivan`);
        const decisionsQuery = query(
            collection(db, 'investTurnDecisions'),
            where('seasonId', '==', SEASON_ID),
        );

        let seasonReady = false;
        let edenReady = false;
        let sivanReady = false;

        const maybeFinishLoad = () => {
            if (seasonReady && edenReady && sivanReady) setLoading(false);
        };

        const unsubSeason = onSnapshot(
            seasonRef,
            async (snap) => {
                if (!snap.exists()) {
                    const init = createInitialSeason();
                    setSeason(init);
                    try {
                        await setDoc(seasonRef, init, { merge: true });
                    } catch (err) {
                        console.error('[useInvestGame] Failed to init season:', err);
                    }
                } else {
                    setSeason({ ...createInitialSeason(), ...(snap.data() as Partial<InvestSeasonDoc>) });
                }
                seasonReady = true;
                maybeFinishLoad();
            },
            (err) => {
                console.error('[useInvestGame] Season subscription error:', err);
                seasonReady = true;
                maybeFinishLoad();
            },
        );

        const unsubEden = onSnapshot(
            edenRef,
            async (snap) => {
                if (!snap.exists()) {
                    const init = createInitialPlayer('eden');
                    setPlayers((prev) => ({ ...prev, eden: init }));
                    try {
                        await setDoc(edenRef, init, { merge: true });
                    } catch (err) {
                        console.error('[useInvestGame] Failed to init eden:', err);
                    }
                } else {
                    setPlayers((prev) => ({
                        ...prev,
                        eden: { ...createInitialPlayer('eden'), ...(snap.data() as Partial<InvestPlayerDoc>) },
                    }));
                }
                edenReady = true;
                maybeFinishLoad();
            },
            (err) => {
                console.error('[useInvestGame] Eden player subscription error:', err);
                edenReady = true;
                maybeFinishLoad();
            },
        );

        const unsubSivan = onSnapshot(
            sivanRef,
            async (snap) => {
                if (!snap.exists()) {
                    const init = createInitialPlayer('sivan');
                    setPlayers((prev) => ({ ...prev, sivan: init }));
                    try {
                        await setDoc(sivanRef, init, { merge: true });
                    } catch (err) {
                        console.error('[useInvestGame] Failed to init sivan:', err);
                    }
                } else {
                    setPlayers((prev) => ({
                        ...prev,
                        sivan: { ...createInitialPlayer('sivan'), ...(snap.data() as Partial<InvestPlayerDoc>) },
                    }));
                }
                sivanReady = true;
                maybeFinishLoad();
            },
            (err) => {
                console.error('[useInvestGame] Sivan player subscription error:', err);
                sivanReady = true;
                maybeFinishLoad();
            },
        );

        const unsubDecisions = onSnapshot(
            decisionsQuery,
            (snap) => {
                const next: Record<string, TurnDecisionDoc> = {};
                for (const d of snap.docs) {
                    next[d.id] = { id: d.id, ...(d.data() as Omit<TurnDecisionDoc, 'id'>) };
                }
                setDecisions(next);
            },
            (err) => {
                console.error('[useInvestGame] Decisions subscription error:', err);
            },
        );

        return () => {
            unsubSeason();
            unsubEden();
            unsubSivan();
            unsubDecisions();
        };
    }, [currentUser, userLoading]);

    const todayIso = toLocalIsoDate(new Date());
    const currentTurn = useMemo(() => computeCurrentTurn(season, todayIso), [season, todayIso]);
    const freeTradingUnlocked = isFreeTradingUnlocked(currentTurn, season.freeTradingUnlockTurn);

    const myPaydayState = useMemo(
        () => creditDuePaydays(players[myPlayerId], currentTurn),
        [players, myPlayerId, currentTurn],
    );
    const partnerPaydayState = useMemo(
        () => creditDuePaydays(players[partnerPlayerId], currentTurn),
        [players, partnerPlayerId, currentTurn],
    );
    const myPlayer = myPaydayState.player;
    const partnerPlayer = partnerPaydayState.player;

    const myTodayDecisionId = `${SEASON_ID}_t${currentTurn}_${myPlayerId}`;
    const partnerTodayDecisionId = `${SEASON_ID}_t${currentTurn}_${partnerPlayerId}`;
    const myTodayDecision = decisions[myTodayDecisionId] ?? null;
    const partnerTodayDecision = decisions[partnerTodayDecisionId] ?? null;

    const myPrevDecision =
        currentTurn > 1 ? decisions[`${SEASON_ID}_t${currentTurn - 1}_${myPlayerId}`] ?? null : null;
    const partnerPrevDecision =
        currentTurn > 1 ? decisions[`${SEASON_ID}_t${currentTurn - 1}_${partnerPlayerId}`] ?? null : null;

    const bothDoneToday = Boolean(myTodayDecision && partnerTodayDecision);

    const persistPlayer = useCallback(
        async (playerId: InvestPlayerId, nextDoc: InvestPlayerDoc) => {
            if (DEV_AUTH_BYPASS) {
                setPlayers((prev) => {
                    const updated = { ...prev, [playerId]: nextDoc };
                    saveDevStore({ season, players: updated, decisions });
                    return updated;
                });
                return;
            }
            await setDoc(doc(db, 'investPlayers', `${SEASON_ID}_${playerId}`), nextDoc, { merge: true });
        },
        [decisions, season],
    );

    // Automatically persist newly due paydays once per player when opening a Payday turn
    useEffect(() => {
        if (loading || myPaydayState.paydaysCredited <= 0) return;
        const creditedPlayer = myPaydayState.player;
        if (DEV_AUTH_BYPASS) {
            queueMicrotask(() => {
                void persistPlayer(myPlayerId, creditedPlayer);
            });
            return;
        }
        void setDoc(doc(db, 'investPlayers', `${SEASON_ID}_${myPlayerId}`), creditedPlayer, { merge: true });
    }, [loading, myPaydayState.paydaysCredited, myPaydayState.player, myPlayerId, persistPlayer]);

    const submitDailyChoice = useCallback(
        async (choice: ScenarioChoice, customAmountEur?: number, options?: { fundBySwap?: boolean }) => {
            if (myTodayDecision) return { ok: false, error: 'You already locked in today’s decision.' };

            const beforeSummary = computePortfolioSummary(myPlayer, currentTurn);
            const { player: updatedPlayer, trades, executedEur } = applyScenarioChoice(
                myPlayer,
                choice,
                customAmountEur,
                currentTurn,
                options,
            );

            const decisionDoc: TurnDecisionDoc = {
                id: myTodayDecisionId,
                seasonId: SEASON_ID,
                turn: currentTurn,
                playerId: myPlayerId,
                choiceId: choice.id,
                choiceLabel: choice.shortLabel,
                actionType: choice.actionType,
                amountEur: executedEur,
                tradesExecuted: trades,
                portfolioBeforeEur: beforeSummary.totalEur,
                submittedAt: new Date().toISOString(),
            };

            if (DEV_AUTH_BYPASS) {
                const nextPlayers = { ...players, [myPlayerId]: updatedPlayer };
                const nextDecisions = { ...decisions, [myTodayDecisionId]: decisionDoc };
                setPlayers(nextPlayers);
                setDecisions(nextDecisions);
                saveDevStore({ season, players: nextPlayers, decisions: nextDecisions });
                return { ok: true, trades, executedEur };
            }

            await Promise.all([
                setDoc(doc(db, 'investPlayers', `${SEASON_ID}_${myPlayerId}`), updatedPlayer, { merge: true }),
                setDoc(doc(db, 'investTurnDecisions', myTodayDecisionId), decisionDoc, { merge: true }),
            ]);

            return { ok: true, trades, executedEur };
        },
        [currentTurn, decisions, myPlayer, myPlayerId, myTodayDecision, myTodayDecisionId, players, season],
    );

    const executeFreeTrade = useCallback(
        async (type: 'buy' | 'sell', ticker: AssetTicker, amountEur: number) => {
            if (!freeTradingUnlocked) {
                return {
                    ok: false,
                    error: `Free trading unlocks on Day ${season.freeTradingUnlockTurn} (${season.freeTradingUnlockTurn - currentTurn} days to go).`,
                };
            }
            const res =
                type === 'buy'
                    ? executeBuy(myPlayer, ticker, amountEur, currentTurn, 'free-trade')
                    : executeSell(myPlayer, ticker, amountEur, currentTurn, 'free-trade');
            if (res.error || !res.trade) {
                return { ok: false, error: res.error ?? 'Unable to execute trade.' };
            }
            await persistPlayer(myPlayerId, res.player);
            return { ok: true, trade: res.trade };
        },
        [currentTurn, freeTradingUnlocked, myPlayer, myPlayerId, persistPlayer, season.freeTradingUnlockTurn],
    );

    /**
     * "Next Turn Together" Couch Fast-Forward:
     * Only active once BOTH Eden and Sivan have locked in today's turn!
     * Advances shared manualAdvanceOffset by +1 turn cleanly.
     */
    const advanceTurnTogether = useCallback(async () => {
        if (!bothDoneToday && !DEV_AUTH_BYPASS) {
            return {
                ok: false,
                error: `Both you and ${USER_PROFILES[partnerPlayerId].name} need to lock in today’s move first!`,
            };
        }
        if (currentTurn >= season.totalTurns) {
            return { ok: false, error: 'You have completed all 360 turns of the 10-year market journey!' };
        }
        const nextSeason: InvestSeasonDoc = {
            ...season,
            manualAdvanceOffset: (season.manualAdvanceOffset ?? 0) + 1,
            nextTurnVote: {},
        };

        if (DEV_AUTH_BYPASS) {
            setSeason(nextSeason);
            saveDevStore({ season: nextSeason, players, decisions });
            return { ok: true };
        }

        await setDoc(doc(db, 'investSeasons', SEASON_ID), nextSeason, { merge: true });
        return { ok: true };
    }, [bothDoneToday, currentTurn, decisions, partnerPlayerId, players, season]);

    const markTermLearned = useCallback(
        async (termId: string) => {
            if (myPlayer.learnedTerms.includes(termId)) return;
            const updated: InvestPlayerDoc = {
                ...myPlayer,
                learnedTerms: [...myPlayer.learnedTerms, termId],
            };
            await persistPlayer(myPlayerId, updated);
        },
        [myPlayer, myPlayerId, persistPlayer],
    );

    const completeFtue = useCallback(async () => {
        if (myPlayer.ftueCompleted) return;
        await persistPlayer(myPlayerId, { ...myPlayer, ftueCompleted: true });
    }, [myPlayer, myPlayerId, persistPlayer]);

    const markFreeTradeCelebrated = useCallback(async () => {
        if (myPlayer.freeTradeCelebrated) return;
        await persistPlayer(myPlayerId, { ...myPlayer, freeTradeCelebrated: true });
    }, [myPlayer, myPlayerId, persistPlayer]);

    // Dev-only helpers for local interactive demo (strictly disabled in production)
    const demoSimulatePartner = useCallback(() => {
        if (!DEV_AUTH_BYPASS || partnerTodayDecision) return;
        const sc = getScenarioForTurn(currentTurn);
        const myChoiceId = myTodayDecision?.choiceId;
        const partnerChoice =
            sc.choices.find((c) => c.id !== myChoiceId && c.actionType === 'buy') ??
            sc.choices.find((c) => c.id !== myChoiceId) ??
            sc.choices[1];
        const beforeSum = computePortfolioSummary(partnerPlayer, currentTurn);
        const { player: updatedPartner, trades, executedEur } = applyScenarioChoice(
            partnerPlayer,
            partnerChoice,
            partnerChoice.defaultAmountEur,
            currentTurn,
        );
        const decisionDoc: TurnDecisionDoc = {
            id: partnerTodayDecisionId,
            seasonId: SEASON_ID,
            turn: currentTurn,
            playerId: partnerPlayerId,
            choiceId: partnerChoice.id,
            choiceLabel: partnerChoice.shortLabel,
            actionType: partnerChoice.actionType,
            amountEur: executedEur,
            tradesExecuted: trades,
            portfolioBeforeEur: beforeSum.totalEur,
            submittedAt: new Date().toISOString(),
        };
        const nextPlayers = { ...players, [partnerPlayerId]: updatedPartner };
        const nextDecisions = { ...decisions, [partnerTodayDecisionId]: decisionDoc };
        setPlayers(nextPlayers);
        setDecisions(nextDecisions);
        saveDevStore({ season, players: nextPlayers, decisions: nextDecisions });
    }, [
        currentTurn,
        decisions,
        myTodayDecision?.choiceId,
        partnerPlayer,
        partnerPlayerId,
        partnerTodayDecision,
        partnerTodayDecisionId,
        players,
        season,
    ]);

    const demoJumpToDay30 = useCallback(() => {
        if (!DEV_AUTH_BYPASS) return;
        const neededOffset = Math.max(0, FREE_TRADING_UNLOCK_TURN - currentTurn);
        const nextSeason: InvestSeasonDoc = {
            ...season,
            manualAdvanceOffset: (season.manualAdvanceOffset ?? 0) + neededOffset,
        };
        const syncedPlayers: Record<InvestPlayerId, InvestPlayerDoc> = {
            eden: creditDuePaydays(players.eden, FREE_TRADING_UNLOCK_TURN).player,
            sivan: creditDuePaydays(players.sivan, FREE_TRADING_UNLOCK_TURN).player,
        };
        setSeason(nextSeason);
        setPlayers(syncedPlayers);
        saveDevStore({ season: nextSeason, players: syncedPlayers, decisions });
    }, [currentTurn, decisions, players, season]);

    const demoReset = useCallback(() => {
        if (!DEV_AUTH_BYPASS) return;
        const freshSeason = createInitialSeason();
        const freshPlayers = {
            eden: createInitialPlayer('eden'),
            sivan: createInitialPlayer('sivan'),
        };
        setSeason(freshSeason);
        setPlayers(freshPlayers);
        setDecisions({});
        saveDevStore({ season: freshSeason, players: freshPlayers, decisions: {} });
    }, []);

    return {
        loading,
        season,
        currentTurn,
        myPlayerId,
        partnerPlayerId,
        myPlayer,
        partnerPlayer,
        myTodayDecision,
        partnerTodayDecision,
        myPrevDecision,
        partnerPrevDecision,
        bothDoneToday,
        freeTradingUnlocked,
        submitDailyChoice,
        executeFreeTrade,
        advanceTurnTogether,
        markTermLearned,
        completeFtue,
        markFreeTradeCelebrated,
        demoSimulatePartner,
        demoJumpToDay30,
        demoReset,
    };
}
