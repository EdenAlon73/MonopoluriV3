"use client";

import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { BookOpen, FastForward, GraduationCap, HelpCircle, RotateCcw, TrendingUp, Unlock, UserCheck } from 'lucide-react';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { SkeletonStatCard } from '@/components/ui/Skeleton';
import { useInvestGame } from '@/hooks/useInvestGame';
import { DEV_AUTH_BYPASS } from '@/lib/devMock';
import { USER_PROFILES } from '@/lib/owners';
import { AssetTicker } from '@/data/invest/marketHistory';
import { GLOSSARY_TERMS } from '@/data/invest/glossary';
import { getChapterInfo } from '@/lib/investEngine';
import { CompetitionBanner } from '@/components/invest/CompetitionBanner';
import { DailyTurnView } from '@/components/invest/DailyTurnView';
import { PortfolioView } from '@/components/invest/PortfolioView';
import { MarketView } from '@/components/invest/MarketView';
import { AssetDetailSheet } from '@/components/invest/AssetDetailSheet';
import { GlossaryDrawer } from '@/components/invest/GlossaryDrawer';
import { InvestFTUE, InvestTabId } from '@/components/invest/InvestFTUE';

export default function InvestPage() {
    const {
        loading,
        season,
        seasonTurn,
        currentTurn,
        isCatchingUp,
        myPlayerId,
        partnerPlayerId,
        myPlayer,
        partnerPlayer,
        myTodayDecision,
        partnerTodayDecision,
        myPrevDecision,
        bothDoneToday,
        freeTradingUnlocked,
        freeTradingPausedForCatchUp,
        submitDailyChoice,
        continueCatchUp,
        executeFreeTrade,
        advanceTurnTogether,
        markTermLearned,
        completeFtue,
        markFreeTradeCelebrated,
        demoSimulatePartner,
        demoJumpToDay30,
        demoSimulateMissedDays,
        demoReset,
    } = useInvestGame();

    const [activeTab, setActiveTab] = useState<InvestTabId>('today');
    const [selectedAsset, setSelectedAsset] = useState<AssetTicker | null>(null);
    const [showGlossary, setShowGlossary] = useState(false);
    const [manualTourOpen, setManualTourOpen] = useState(false);
    const [graduationModalDismissed, setGraduationModalDismissed] = useState(false);

    const showFtue = manualTourOpen || (!loading && !myPlayer.ftueCompleted);
    const showGraduationModal =
        !loading &&
        freeTradingUnlocked &&
        !myPlayer.freeTradeCelebrated &&
        !showFtue &&
        !graduationModalDismissed;

    useEffect(() => {
        if (showGraduationModal) {
            confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
        }
    }, [showGraduationModal]);

    if (loading) {
        return (
            <div className="max-w-4xl mx-auto space-y-4">
                <SkeletonStatCard />
                <SkeletonStatCard />
                <SkeletonStatCard />
            </div>
        );
    }

    const edenPlayer = myPlayerId === 'eden' ? myPlayer : partnerPlayer;
    const sivanPlayer = myPlayerId === 'sivan' ? myPlayer : partnerPlayer;
    const edenDoneToday =
        myPlayerId === 'eden' ? Boolean(myTodayDecision) : Boolean(partnerTodayDecision);
    const sivanDoneToday =
        myPlayerId === 'sivan' ? Boolean(myTodayDecision) : Boolean(partnerTodayDecision);
    const partnerName = USER_PROFILES[partnerPlayerId].name;

    const chapter = getChapterInfo(currentTurn);

    return (
        <div className="max-w-4xl mx-auto space-y-4">
            {/* Page Header */}
            <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="h-8 w-8 rounded-control bg-brand-500 text-white flex items-center justify-center shadow-card shrink-0">
                            <TrendingUp className="w-4 h-4" />
                        </div>
                        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
                            Invest
                        </h1>
                        <span className="rounded-full bg-brand-50 border border-brand-200 px-2.5 py-0.5 text-xs font-bold text-brand-700 font-mono whitespace-nowrap">
                            Day {currentTurn}
                            <span className="hidden sm:inline">/{season.totalTurns}</span>
                        </span>
                        {isCatchingUp && (
                            <span className="rounded-full bg-warning-50 border border-warning-600/30 px-2 py-0.5 text-[11px] font-bold text-warning-700 whitespace-nowrap">
                                Catch-up
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                            data-ftue-target="glossary-btn"
                            size="sm"
                            variant="secondary"
                            onClick={() => setShowGlossary(true)}
                            className="h-10 gap-1.5 px-3"
                        >
                            <BookOpen className="w-4 h-4 text-brand-600" />
                            <span className="hidden xs:inline sm:inline">Glossary</span>
                            <span dir="rtl" className="hidden md:inline text-brand-700 font-semibold">
                                מילון
                            </span>
                            <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[11px] font-mono font-bold text-brand-700">
                                {myPlayer.learnedTerms.length}/{GLOSSARY_TERMS.length}
                            </span>
                        </Button>
                        <Button
                            size="icon-sm"
                            variant="secondary"
                            onClick={() => setManualTourOpen(true)}
                            className="h-10 w-10 sm:w-auto sm:px-3 gap-1"
                            title="Replay guided tour"
                            aria-label="Replay guided tour"
                        >
                            <HelpCircle className="w-4 h-4 text-ink-secondary" />
                            <span className="hidden sm:inline text-xs">Tour</span>
                        </Button>
                    </div>
                </div>
                <p className="text-xs sm:text-sm text-ink-secondary">
                    Chapter {chapter.chapter}: {chapter.title} · 10-year OP Bank market replay
                </p>
            </div>

            {/* Eden vs. Sivan Head-to-Head Competition Banner */}
            <CompetitionBanner
                myPlayerId={myPlayerId}
                eden={edenPlayer}
                sivan={sivanPlayer}
                currentTurn={currentTurn}
                seasonTurn={seasonTurn}
                edenDoneToday={edenDoneToday}
                sivanDoneToday={sivanDoneToday}
                freeTradingUnlocked={freeTradingUnlocked}
                freeTradingPausedForCatchUp={freeTradingPausedForCatchUp}
            />

            {/* Primary Sub-Navigation */}
            <SegmentedControl<InvestTabId>
                aria-label="Investments sections"
                value={activeTab}
                onChange={setActiveTab}
                options={[
                    {
                        value: 'today',
                        label: isCatchingUp
                            ? myTodayDecision
                                ? `Day ${currentTurn} ✓`
                                : `Day ${currentTurn}`
                            : myTodayDecision
                              ? 'Today ✓'
                              : 'Today',
                    },
                    { value: 'portfolio', label: 'Portfolio' },
                    { value: 'market', label: 'Market' },
                ]}
            />

            {/* Active Tab Content */}
            {activeTab === 'today' && (
                <DailyTurnView
                    key={currentTurn}
                    myPlayerId={myPlayerId}
                    partnerPlayerId={partnerPlayerId}
                    myPlayer={myPlayer}
                    partnerLastCompletedTurn={partnerPlayer.lastCompletedTurn ?? 0}
                    currentTurn={currentTurn}
                    seasonTurn={seasonTurn}
                    isCatchingUp={isCatchingUp}
                    myTodayDecision={myTodayDecision}
                    partnerTodayDecision={partnerTodayDecision}
                    myPrevDecision={myPrevDecision}
                    bothDoneToday={bothDoneToday}
                    onSubmitChoice={submitDailyChoice}
                    onContinueCatchUp={continueCatchUp}
                    onAdvanceTurnTogether={advanceTurnTogether}
                    onSelectAsset={setSelectedAsset}
                    onLearnTerm={markTermLearned}
                />
            )}

            {activeTab === 'portfolio' && (
                <PortfolioView
                    myPlayerId={myPlayerId}
                    myPlayer={myPlayer}
                    partnerPlayer={partnerPlayer}
                    currentTurn={currentTurn}
                    freeTradingUnlocked={freeTradingUnlocked}
                    onSelectAsset={setSelectedAsset}
                    onGoToMarket={() => setActiveTab('market')}
                    onLearnTerm={markTermLearned}
                />
            )}

            {activeTab === 'market' && (
                <MarketView
                    myPlayer={myPlayer}
                    currentTurn={currentTurn}
                    seasonTurn={seasonTurn}
                    freeTradingUnlocked={freeTradingUnlocked}
                    freeTradingPausedForCatchUp={freeTradingPausedForCatchUp}
                    onSelectAsset={setSelectedAsset}
                    onLearnTerm={markTermLearned}
                />
            )}

            {/* Local Demo Controls (dev bypass only — stripped in production) */}
            {DEV_AUTH_BYPASS && (
                <div className="rounded-card border border-dashed border-brand-300 bg-brand-50/40 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-brand-700">Local Demo Controls:</span>
                    <div className="flex flex-wrap gap-1.5">
                        {!partnerTodayDecision && (
                            <Button size="sm" variant="secondary" onClick={demoSimulatePartner} className="gap-1.5 text-xs">
                                <UserCheck className="w-3.5 h-3.5 text-brand-600" />
                                Simulate {partnerName}’s Day {currentTurn} Pick
                            </Button>
                        )}
                        <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => demoSimulateMissedDays(2)}
                            className="gap-1.5 text-xs"
                        >
                            <FastForward className="w-3.5 h-3.5 text-warning-600" />
                            Simulate +2 Missed Days
                        </Button>
                        {!freeTradingUnlocked && !freeTradingPausedForCatchUp && (
                            <Button size="sm" variant="secondary" onClick={demoJumpToDay30} className="gap-1.5 text-xs">
                                <Unlock className="w-3.5 h-3.5 text-success-600" />
                                Preview Day 30 Unlock
                            </Button>
                        )}
                        <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                                setGraduationModalDismissed(false);
                                demoReset();
                            }}
                            className="gap-1.5 text-xs"
                        >
                            <RotateCcw className="w-3.5 h-3.5 text-ink-secondary" />
                            Reset Demo (Replay FTUE)
                        </Button>
                    </div>
                </div>
            )}

            {/* Asset Detail & Free Trade Sheet */}
            <AssetDetailSheet
                key={selectedAsset ?? 'none'}
                ticker={selectedAsset}
                onClose={() => setSelectedAsset(null)}
                myPlayer={myPlayer}
                currentTurn={currentTurn}
                seasonTurn={seasonTurn}
                freeTradingUnlocked={freeTradingUnlocked}
                freeTradingPausedForCatchUp={freeTradingPausedForCatchUp}
                onExecuteTrade={executeFreeTrade}
                onLearnTerm={markTermLearned}
            />

            {/* Bilingual English + Hebrew Glossary Drawer */}
            <GlossaryDrawer
                isOpen={showGlossary}
                onClose={() => setShowGlossary(false)}
                learnedTerms={myPlayer.learnedTerms}
                onLearnTerm={markTermLearned}
            />

            {/* 7-Step Dimmed-Screen Spotlight FTUE */}
            <InvestFTUE
                isOpen={showFtue}
                myPlayerId={myPlayerId}
                partnerPlayerId={partnerPlayerId}
                onClose={() => setManualTourOpen(false)}
                onComplete={() => {
                    setManualTourOpen(false);
                    completeFtue();
                }}
                onSwitchTab={setActiveTab}
            />

            {/* Day 30 Graduation Celebration Modal */}
            <Modal
                isOpen={showGraduationModal}
                onClose={() => {
                    setGraduationModalDismissed(true);
                    markFreeTradeCelebrated();
                }}
                title="Day 30: Free Trading Unlocked"
            >
                <div className="space-y-4 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-success-50 text-success-600">
                        <GraduationCap className="w-8 h-8" />
                    </div>
                    <div>
                        <h4 className="text-lg font-bold text-ink">
                            You finished Month 1
                        </h4>
                        <p className="mt-1.5 text-sm text-ink-secondary leading-relaxed">
                            Alongside your daily choices, you can now buy and sell all 19 OP funds and stocks directly in the <strong>Market</strong> tab.
                        </p>
                    </div>
                    <Button
                        className="w-full gap-2"
                        onClick={() => {
                            setGraduationModalDismissed(true);
                            markFreeTradeCelebrated();
                            setActiveTab('market');
                        }}
                    >
                        <Unlock className="w-4 h-4" />
                        Go to Market
                    </Button>
                </div>
            </Modal>
        </div>
    );
}
