"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Wallet, Target, BarChart3, Sparkles, Settings, Receipt, RotateCw, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUser } from '@/contexts/UserContext';
import { useTransactions } from '@/hooks/useTransactions';
import { useGoals } from '@/hooks/useGoals';
import { Button } from '@/components/ui/Button';
import { Dock } from '@/components/ui/dock-two';
import FloatingActionMenu from '@/components/ui/floating-action-menu';
import { AddTransactionModal } from '@/components/modals/AddTransactionModal';
import { AddGoalModal } from '@/components/modals/AddGoalModal';
import { SettingsModal } from '@/components/settings/SettingsModal';
import { User } from '@/contexts/UserContext';

type DockItem = {
    icon: typeof Wallet;
    label: string;
    onClick?: () => void;
    className?: string;
    active?: boolean;
};

function ProfileMenu({ currentUser, onLogout }: { currentUser: User; onLogout: () => Promise<void> }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="relative">
            <button
                onClick={() => setOpen(!open)}
                className="flex items-center justify-center sm:justify-start gap-0 sm:gap-2 bg-white border border-border rounded-full px-2 sm:pl-1 sm:pr-3 py-1 shadow-card hover:shadow-raised transition min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50"
                aria-label="Account menu"
                aria-expanded={open}
            >
                {currentUser.photoURL ? (
                    <Image
                        src={currentUser.photoURL}
                        alt="User"
                        width={32}
                        height={32}
                        className="w-8 h-8 rounded-full object-cover"
                    />
                ) : (
                    <div
                        className="w-8 h-8 rounded-full"
                        style={{ backgroundColor: currentUser.color }}
                    ></div>
                )}
                <span className="text-sm font-medium truncate max-w-[80px] hidden sm:inline">{currentUser.name.split(' ')[0]}</span>
            </button>
            {open && (
                <div className="absolute right-0 mt-2 bg-white border border-border rounded-control shadow-raised py-1.5 w-36 z-50">
                    <button
                        onClick={() => {
                            setOpen(false);
                            onLogout();
                        }}
                        className="w-full text-left px-3 py-2.5 text-sm hover:bg-surface-subtle focus-visible:outline-none focus-visible:bg-surface-subtle"
                    >
                        Sign Out
                    </button>
                </div>
            )}
        </div>
    );
}

export function Shell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();
    const { currentUser, login, logout, loading: userLoading } = useUser();
    const { transactions, loading: transactionsLoading, addTransaction } = useTransactions();
    const { addGoal } = useGoals();
    const [showSettingsModal, setShowSettingsModal] = useState(false);
    const [showTxModal, setShowTxModal] = useState(false);
    const [showGoalModal, setShowGoalModal] = useState(false);
    const isAuthPage = pathname.startsWith('/auth');

    // Avoid hydration mismatches for the floating dock: false during SSR/static
    // render, true on the client.
    const navMounted = useSyncExternalStore(
        () => () => { },
        () => true,
        () => false,
    );

    useEffect(() => {
        if (userLoading) return;

        // Send unauthenticated users to the auth page
        if (!currentUser && !isAuthPage) {
            router.replace('/auth');
        }

        // If already signed in and on the auth page, go to transactions
        if (currentUser && isAuthPage) {
            router.replace('/transactions');
        }
    }, [currentUser, isAuthPage, router, userLoading]);

    const navItems = useMemo(() => [
        { icon: Wallet, label: 'Transactions', href: '/transactions' },
        { icon: Target, label: 'Goals', href: '/goals' },
        { icon: TrendingUp, label: 'Invest', href: '/invest' },
        { icon: BarChart3, label: 'Analytics', href: '/analytics' },
        { icon: Sparkles, label: 'AI Insights', href: '/ai-insights' },
    ], []);

    const isFabRoute = pathname.startsWith('/transactions') || pathname.startsWith('/goals') || pathname.startsWith('/recurring');

    const dockItems: DockItem[] = [
        ...navItems.map(item => ({
            icon: item.icon,
            label: item.label,
            active: pathname === item.href,
            onClick: () => router.push(item.href),
        })),
        {
            icon: Settings,
            label: 'Settings',
            onClick: () => setShowSettingsModal(true),
            active: false,
            className: cn(!currentUser && "opacity-60 cursor-not-allowed"),
        }
    ];

    if (isAuthPage) {
        return (
            <div className="min-h-screen bg-surface-subtle text-ink flex flex-col">
                <main className="flex-1 flex items-center justify-center px-4 py-10">
                    {children}
                </main>
            </div>
        );
    }

    return (
        <>
            <div className="min-h-screen bg-surface-subtle text-ink flex flex-col">
                <header className="flex items-center justify-between px-6 pb-4 pt-[max(1rem,env(safe-area-inset-top))] sticky top-0 z-20 bg-surface-subtle/80 backdrop-blur">
                    <div
                        className="flex items-center gap-2 cursor-pointer select-none"
                        onClick={() => router.push('/transactions')}
                    >
                        <span className="text-xl font-bold font-sans">Monopoluri<span className="text-brand-500">V3</span></span>
                    </div>
                    <div className="flex items-center gap-3">
                        {currentUser ? (
                            <ProfileMenu currentUser={currentUser} onLogout={logout} />
                        ) : (
                            <Button size="sm" onClick={login}>Sign In</Button>
                        )}
                    </div>
                </header>

                <main className="flex-1 overflow-auto px-4 sm:px-6 pb-28 pt-2 font-sans">
                    {children}
                </main>

                {navMounted && (
                    <Dock
                        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1rem)] sm:w-auto"
                        items={dockItems}
                    />
                )}

                {isFabRoute && (
                    <FloatingActionMenu
                        options={[
                            {
                                label: 'Transaction',
                                Icon: <Receipt className="w-4 h-4" />,
                                onClick: () => setShowTxModal(true),
                            },
                            {
                                label: 'Recurring',
                                Icon: <RotateCw className="w-4 h-4" />,
                                onClick: () => router.push('/recurring'),
                            },
                            {
                                label: 'Goal',
                                Icon: <Target className="w-4 h-4" />,
                                onClick: () => setShowGoalModal(true),
                            },
                        ]}
                    />
                )}
            </div>

            <SettingsModal
                isOpen={showSettingsModal}
                onClose={() => setShowSettingsModal(false)}
                transactions={transactions}
                transactionsLoading={transactionsLoading}
            />

            <AddTransactionModal
                isOpen={showTxModal}
                onClose={() => setShowTxModal(false)}
                onSave={async (tx) => {
                    await addTransaction(tx);
                    setShowTxModal(false);
                    router.push('/transactions');
                }}
            />
            <AddGoalModal
                isOpen={showGoalModal}
                onClose={() => setShowGoalModal(false)}
                onSave={async (goal) => {
                    await addGoal(goal);
                    setShowGoalModal(false);
                    router.push('/goals');
                }}
            />
        </>
    );
}
