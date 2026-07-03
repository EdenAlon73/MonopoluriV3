"use client";

import React, { useState } from 'react';
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Shield, Smartphone, Plane, Dumbbell, Gift, Monitor, Car, Home, Plus, Target } from "lucide-react";
import confetti from 'canvas-confetti';
import { cn } from '@/lib/utils';
import { useUser } from '@/contexts/UserContext';
import { useGoals } from '@/hooks/useGoals';
import { Goal } from '@/types/goals';
import { AddFundsModal } from '@/components/modals/AddFundsModal';
import { AddGoalModal } from '@/components/modals/AddGoalModal';
import { formatEuro } from '@/lib/format';
import { formatRelativeDeadline } from '@/lib/datePolicy';

const ICON_MAP: Record<string, React.ElementType> = {
    shield: Shield, laptop: Smartphone, plane: Plane, dumbbell: Dumbbell,
    gift: Gift, desktop: Monitor, car: Car, home: Home
};

const COLOR_MAP: Record<string, string> = {
    slate: 'bg-slate-100 text-slate-700',
    amber: 'bg-amber-100 text-amber-700',
    stone: 'bg-stone-100 text-stone-700',
    red: 'bg-red-100 text-red-700',
};

const DEADLINE_TONE_CLASS = {
    normal: 'text-ink-secondary',
    warning: 'text-warning-700',
    overdue: 'text-danger-600',
} as const;

function GoalCardSkeleton() {
    return (
        <div className="rounded-card border border-border bg-white p-6 shadow-card space-y-4" aria-busy="true">
            <div className="flex justify-between">
                <Skeleton className="h-12 w-12 rounded-xl" />
                <div className="space-y-2 text-right">
                    <Skeleton className="h-6 w-24 ml-auto" />
                    <Skeleton className="h-3.5 w-16 ml-auto" />
                </div>
            </div>
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-2.5 w-full rounded-full" />
            <Skeleton className="h-11 w-full rounded-control" />
        </div>
    );
}

export default function GoalsPage() {
    const { currentUser } = useUser();
    const { goals, loading, addFunds, addGoal } = useGoals();

    const [isAddFundsOpen, setIsAddFundsOpen] = useState(false);
    const [isAddGoalOpen, setIsAddGoalOpen] = useState(false);
    const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);

    const handleGoalComplete = () => {
        confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#FFD700', '#FFA500', '#0073ea', '#ffffff']
        });
    };

    const handleAddFundsClick = (goal: Goal) => {
        setSelectedGoal(goal);
        setIsAddFundsOpen(true);
    };

    const handleConfirmFunds = async (amount: number) => {
        if (!selectedGoal) return;
        const { status } = await addFunds(selectedGoal.id, selectedGoal.savedAmount, selectedGoal.targetAmount, amount);
        if (status === 'Completed') {
            handleGoalComplete();
        }
    };

    if (loading) {
        return (
            <div className="space-y-8 pb-12">
                <div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-ink">Goals</h2>
                    <p className="text-ink-secondary">Track your savings targets</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    <GoalCardSkeleton />
                    <GoalCardSkeleton />
                    <GoalCardSkeleton />
                </div>
            </div>
        );
    }

    const activeGoals = goals.filter(g => g.status === 'Active');
    const completedGoals = goals.filter(g => g.status === 'Completed');

    return (
        <div className="space-y-8 pb-12">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-ink">Goals</h2>
                    <p className="text-ink-secondary">Track your savings targets</p>
                </div>
            </div>

            {/* Active Goals Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {activeGoals.map(goal => {
                    const Icon = ICON_MAP[goal.icon] || Gift;
                    const percent = Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100));
                    const deadline = goal.deadline ? formatRelativeDeadline(goal.deadline) : null;

                    return (
                        <Card key={goal.id} className="p-6 hover:shadow-raised transition-shadow animate-in fade-in duration-200 motion-reduce:animate-none">
                            <div className="flex justify-between items-start mb-4">
                                <div className={`p-3 rounded-xl ${COLOR_MAP[goal.color] || 'bg-surface-inset'}`}>
                                    <Icon size={24} />
                                </div>
                                <div className="text-right">
                                    <div className="font-mono text-2xl font-bold tabular-nums text-ink">{formatEuro(goal.savedAmount)}</div>
                                    <div className="text-sm text-ink-secondary">of {formatEuro(goal.targetAmount)}</div>
                                </div>
                            </div>

                            <h3 className="text-lg font-semibold text-ink mb-2">{goal.title}</h3>

                            <div className="space-y-2 mb-6">
                                <div className="flex justify-between text-xs font-medium">
                                    <span className="text-ink-secondary">{percent}% Saved</span>
                                    {deadline && (
                                        <span className={DEADLINE_TONE_CLASS[deadline.tone]}>{deadline.label}</span>
                                    )}
                                </div>
                                <div className="w-full bg-surface-inset rounded-full h-2.5 overflow-hidden">
                                    <div
                                        className="bg-brand-500 h-full rounded-full transition-all duration-500"
                                        style={{ width: `${percent}%` }}
                                    />
                                </div>
                            </div>

                            <button
                                onClick={() => handleAddFundsClick(goal)}
                                disabled={!currentUser}
                                className={cn(
                                    "w-full min-h-11 rounded-control border-2 border-dashed border-border-strong text-ink-secondary font-medium transition-all flex items-center justify-center gap-2",
                                    "hover:border-brand-500 hover:text-brand-600 hover:bg-brand-50",
                                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50",
                                    "disabled:opacity-50 disabled:pointer-events-none"
                                )}
                            >
                                <Plus size={16} />
                                Add Funds
                            </button>
                        </Card>
                    );
                })}

                {activeGoals.length === 0 && (
                    <EmptyState
                        icon={Target}
                        title="No active goals yet"
                        description="Set a savings target and watch the progress bar fill up."
                        className="col-span-full"
                        action={(
                            <Button onClick={() => setIsAddGoalOpen(true)} disabled={!currentUser}>
                                Create a goal
                            </Button>
                        )}
                    />
                )}
            </div>

            {/* Completed Goals Section */}
            {completedGoals.length > 0 && (
                <div className="pt-8 border-t border-border/60">
                    <h3 className="text-xl font-bold text-ink mb-6 flex items-center gap-2">
                        <Gift className="text-success-600" />
                        Completed Goals
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {completedGoals.map(goal => {
                            const Icon = ICON_MAP[goal.icon] || Gift;
                            return (
                                <Card key={goal.id} className="p-6 bg-success-50/50 border-success-600/20 opacity-80 hover:opacity-100 transition-opacity">
                                    <div className="flex justify-between items-center mb-4">
                                        <div className="p-3 rounded-xl bg-success-50 text-success-700">
                                            <Icon size={24} />
                                        </div>
                                        <span className="bg-success-50 text-success-700 text-xs font-bold px-2 py-1 rounded-full uppercase tracking-wider">
                                            Completed
                                        </span>
                                    </div>
                                    <h3 className="text-lg font-bold text-ink">{goal.title}</h3>
                                    <p className="text-success-700 mt-1 font-medium">
                                        Saved {formatEuro(goal.savedAmount)}
                                    </p>
                                </Card>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* Modals */}
            <AddFundsModal
                isOpen={isAddFundsOpen}
                onClose={() => setIsAddFundsOpen(false)}
                goal={selectedGoal}
                onConfirm={handleConfirmFunds}
            />
            <AddGoalModal
                isOpen={isAddGoalOpen}
                onClose={() => setIsAddGoalOpen(false)}
                onSave={async (goal) => {
                    await addGoal(goal);
                    setIsAddGoalOpen(false);
                }}
            />
        </div>
    );
}
