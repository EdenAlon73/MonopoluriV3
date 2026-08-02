"use client";

import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonChart, SkeletonStatCard } from "@/components/ui/Skeleton";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, AreaChart, Area, ReferenceLine } from 'recharts';
import { ArrowUpRight, ArrowDownRight, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTransactions } from "@/hooks/useTransactions";
import { Transaction } from "@/types/transactions";
import { buildVisibleMonthOptions, getCurrentMonthKey, toLocalIsoDate } from "@/lib/datePolicy";
import { APP_LOCALE, formatDayLabel, formatEuroCompact, formatEuroRounded } from "@/lib/format";
import { CHART_COLORS } from "@/lib/tokens";
import { resolveCategoryForTransaction } from "@/lib/transactionHelpers";
import { getCategoryColor } from "@/lib/categoryIcons";

type Timeframe = 'This Month' | 'Last 3 Months' | 'YTD' | 'All Time' | 'Custom Month';

const TIMEFRAMES: Timeframe[] = ['This Month', 'Last 3 Months', 'YTD', 'All Time'];
const CHART_INITIAL_DIMENSION = { width: 1, height: 1 };

interface AnalyticsReport {
    netWorth: number;
    incomeTotal: number;
    savingsRate: number | null;
    totalSpend: number;
    spendDiff: number;
    trends: { month: string; income: number; expense: number }[];
    balance: { month: string; balance: number }[];
    spending: { category: string; amount: number; color: string }[];
    drilldown: { id: string; name: string; amount: number; date: string; categoryName: string; categoryColor: string }[];
}

function parseDate(dateStr: string) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
}

function formatMonth(date: Date) {
    return date.toLocaleDateString(APP_LOCALE, { month: 'short', year: 'numeric' });
}


function getRange(timeframe: Timeframe, today: Date, customMonth?: number, customYear?: number) {
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    if (timeframe === 'This Month') {
        return { start: startOfMonth, end: endOfMonth, months: 1 };
    }
    if (timeframe === 'Custom Month' && customMonth !== undefined && customYear !== undefined) {
        return {
            start: new Date(customYear, customMonth, 1),
            end: new Date(customYear, customMonth + 1, 0),
            months: 1,
        };
    }
    if (timeframe === 'Last 3 Months') {
        return {
            start: new Date(today.getFullYear(), today.getMonth() - 2, 1),
            end: endOfMonth,
            months: 3,
        };
    }
    if (timeframe === 'YTD') {
        return {
            start: new Date(today.getFullYear(), 0, 1),
            end: endOfMonth,
            months: today.getMonth() + 1,
        };
    }
    return { start: null, end: null, months: 0 };
}

function isWithinRange(date: Date, start: Date | null, end: Date | null) {
    if (start && date < start) return false;
    if (end && date > end) return false;
    return true;
}

function buildReport(transactions: Transaction[], timeframe: Timeframe, today: Date, customMonth?: number, customYear?: number): AnalyticsReport {
    // Filter out future transactions (only include up to today)
    const currentDateStr = toLocalIsoDate(today);
    const pastTransactions = transactions.filter(t => t.date <= currentDateStr);
    
    if (pastTransactions.length === 0) {
        return {
            netWorth: 0,
            incomeTotal: 0,
            savingsRate: null,
            totalSpend: 0,
            spendDiff: 0,
            trends: [],
            balance: [],
            spending: [],
            drilldown: [],
        };
    }

    const range = getRange(timeframe, today, customMonth, customYear);
    const filtered = pastTransactions.filter((t) => isWithinRange(parseDate(t.date), range.start, range.end));

    // If timeframe is All Time, use all past transactions; otherwise use filtered (but handle empty)
    const slice = timeframe === 'All Time' ? pastTransactions : filtered;
    if (slice.length === 0) {
        return {
            netWorth: 0,
            incomeTotal: 0,
            savingsRate: null,
            totalSpend: 0,
            spendDiff: 0,
            trends: [],
            balance: [],
            spending: [],
            drilldown: [],
        };
    }

    const incomeTotal = slice.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const expenseTotal = slice.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

    const netWorth = incomeTotal - expenseTotal;
    const savingsRate = incomeTotal > 0 ? Math.round(((incomeTotal - expenseTotal) / incomeTotal) * 100) : null;
    const totalSpend = expenseTotal;

    // Spend diff vs previous equivalent period
    let spendDiff = 0;
    if (range.start && range.months > 0) {
        const prevStart = new Date(range.start.getFullYear(), range.start.getMonth() - range.months, 1);
        const prevEnd = new Date(range.start.getFullYear(), range.start.getMonth(), 0);
        const prevExpense = pastTransactions
            .filter(t => t.type === 'expense' && isWithinRange(parseDate(t.date), prevStart, prevEnd))
            .reduce((sum, t) => sum + t.amount, 0);
        spendDiff = totalSpend - prevExpense;
    }

    // Trend data (month buckets inside selected range)
    const earliest = pastTransactions.reduce<Date>((min, t) => {
        const d = parseDate(t.date);
        return d < min ? d : min;
    }, parseDate(pastTransactions[0].date));

    const trendStart = range.start ?? earliest;
    const trendEnd = range.end ?? today;
    const months: { [label: string]: { income: number; expense: number } } = {};

    const cursor = new Date(trendStart.getFullYear(), trendStart.getMonth(), 1);
    while (cursor <= trendEnd) {
        months[formatMonth(cursor)] = { income: 0, expense: 0 };
        cursor.setMonth(cursor.getMonth() + 1);
    }

    slice.forEach(tx => {
        const key = formatMonth(parseDate(tx.date));
        if (!months[key]) {
            months[key] = { income: 0, expense: 0 };
        }
        if (tx.type === 'income') {
            months[key].income += tx.amount;
        } else {
            months[key].expense += tx.amount;
        }
    });

    const trends = Object.entries(months).map(([month, vals]) => ({
        month,
        income: vals.income,
        expense: vals.expense,
    }));

    // Cumulative balance: the opening balance is everything before the visible
    // window (since the data cutoff), so the line reflects the true running
    // balance rather than net-within-window.
    const openingBalance = pastTransactions.reduce((sum, t) => {
        if (parseDate(t.date) >= trendStart) return sum;
        return sum + (t.type === 'income' ? t.amount : -t.amount);
    }, 0);

    let running = openingBalance;
    const balance = trends.map(({ month, income, expense }) => {
        running += income - expense;
        return { month, balance: running };
    });

    // Anchor at the prior month's closing balance so single-month timeframes
    // draw a line (opening → closing) instead of a lone dot.
    if (range.start && pastTransactions.some(t => parseDate(t.date) < trendStart)) {
        const prevMonth = new Date(trendStart.getFullYear(), trendStart.getMonth() - 1, 1);
        balance.unshift({ month: formatMonth(prevMonth), balance: openingBalance });
    }

    // Spending by category (expenses only). Colors come from the app-wide
    // category palette so pie slices match the badges on the transactions list.
    const expenseByCategory = new Map<string, { name: string; amount: number; color: string }>();
    slice.filter(t => t.type === 'expense').forEach(tx => {
        const resolved = resolveCategoryForTransaction({
            type: 'expense',
            categoryId: tx.categoryId,
            categoryName: tx.categoryName,
        });
        const entry = expenseByCategory.get(resolved.id) ?? { name: resolved.name, amount: 0, color: getCategoryColor(resolved.id) };
        entry.amount += tx.amount;
        expenseByCategory.set(resolved.id, entry);
    });

    const spending = Array.from(expenseByCategory.values())
        .sort((a, b) => b.amount - a.amount)
        .map((entry) => ({ category: entry.name, amount: entry.amount, color: entry.color }));

    // Drilldown: top expenses
    const drilldown = slice
        .filter(t => t.type === 'expense')
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 6)
        .map(t => {
            const resolved = resolveCategoryForTransaction({
                type: 'expense',
                categoryId: t.categoryId,
                categoryName: t.categoryName,
            });
            return {
                id: t.id,
                name: t.name,
                amount: t.amount,
                date: t.date,
                categoryName: resolved.name,
                categoryColor: getCategoryColor(resolved.id),
            };
        });

    return {
        netWorth,
        incomeTotal,
        savingsRate,
        totalSpend,
        spendDiff,
        trends,
        balance,
        spending,
        drilldown,
    };
}

export default function AnalyticsPage() {
    const { transactions, loading } = useTransactions();
    const [timeframe, setTimeframe] = useState<Timeframe>('This Month');
    // Derived from the ISO string so it refreshes if the app stays open past midnight.
    const todayIso = toLocalIsoDate();
    const today = useMemo(() => new Date(todayIso + 'T00:00:00'), [todayIso]);
    const currentMonthKey = useMemo(() => getCurrentMonthKey(today), [today]);
    const [customMonthKey, setCustomMonthKey] = useState(currentMonthKey);

    const monthOptions = useMemo(() => {
        return buildVisibleMonthOptions(transactions.map((tx) => tx.date), today);
    }, [transactions, today]);

    const effectiveCustomMonthKey = monthOptions.some((option) => option.value === customMonthKey)
        ? customMonthKey
        : currentMonthKey;

    const [customYear, customMonth] = useMemo(() => {
        const [year, month] = effectiveCustomMonthKey.split('-').map(Number);
        return [year, month - 1];
    }, [effectiveCustomMonthKey]);

    const report = useMemo(
        () => buildReport(transactions, timeframe, today, customMonth, customYear),
        [transactions, timeframe, today, customMonth, customYear]
    );

    const hasData = transactions.length > 0 && report.trends.length > 0;

    return (
        <div className="space-y-8">
            <div className="space-y-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-ink">Analytics</h2>
                <div className="flex flex-col sm:flex-row gap-2">
                    <SegmentedControl
                        aria-label="Analytics timeframe"
                        className="sm:flex-1"
                        options={TIMEFRAMES.map((t) => ({ value: t, label: t }))}
                        value={timeframe === 'Custom Month' ? ('' as Timeframe) : timeframe}
                        onChange={(value) => setTimeframe(value)}
                    />
                    <div className="sm:w-48">
                        <Select
                            aria-label="Custom month"
                            className={cn(timeframe === 'Custom Month' && "border-brand-500 ring-2 ring-brand-500/30")}
                            value={timeframe === 'Custom Month' ? effectiveCustomMonthKey : ''}
                            onChange={(e) => {
                                if (e.target.value) {
                                    setCustomMonthKey(e.target.value);
                                    setTimeframe('Custom Month');
                                }
                            }}
                        >
                            <option value="">Custom month…</option>
                            {monthOptions.map(opt => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </Select>
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <SkeletonStatCard />
                        <SkeletonStatCard />
                        <SkeletonStatCard />
                        <SkeletonStatCard />
                    </div>
                    <SkeletonChart />
                    <SkeletonChart />
                </div>
            ) : !hasData ? (
                <EmptyState
                    icon={BarChart3}
                    title="No data for this timeframe"
                    description="Add transactions and the charts will build themselves."
                />
            ) : (
                <>
                    {/* Metrics Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                        <Card className="p-4 sm:p-5">
                            <p className="text-sm text-ink-secondary">Net Balance</p>
                            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">{formatEuroRounded(report.netWorth)}</p>
                        </Card>
                        <Card className="p-4 sm:p-5">
                            <p className="text-sm text-ink-secondary">Income</p>
                            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-success-600">{formatEuroRounded(report.incomeTotal)}</p>
                        </Card>
                        <Card className="p-4 sm:p-5">
                            <p className="text-sm text-ink-secondary">Total Spend</p>
                            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">{formatEuroRounded(report.totalSpend)}</p>
                            <div className={cn("flex items-center text-xs mt-1", report.spendDiff > 0 ? "text-danger-600" : "text-success-600")}>
                                {report.spendDiff > 0 ? <ArrowUpRight size={14} className="mr-1" /> : <ArrowDownRight size={14} className="mr-1" />}
                                <span>{formatEuroRounded(Math.abs(report.spendDiff))} vs previous period</span>
                            </div>
                        </Card>
                        <Card className="p-4 sm:p-5">
                            <p className="text-sm text-ink-secondary">Savings Rate</p>
                            <p className={cn(
                                "mt-2 font-mono text-2xl font-bold tabular-nums",
                                report.savingsRate === null ? "text-ink-muted" : report.savingsRate < 0 ? "text-danger-600" : "text-ink"
                            )}>
                                {report.savingsRate === null ? '—' : `${report.savingsRate}%`}
                            </p>
                            <div className="w-full bg-surface-inset rounded-full h-1.5 mt-2">
                                <div className="bg-brand-500 h-1.5 rounded-full" style={{ width: `${Math.min(Math.max(report.savingsRate ?? 0, 0), 100)}%` }}></div>
                            </div>
                        </Card>
                    </div>

                    <div className="grid min-w-0 grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Income vs Expense Chart */}
                        <Card className="min-w-0 lg:col-span-2">
                            <CardHeader>
                                <CardTitle>Income vs Expenses</CardTitle>
                            </CardHeader>
                            <CardContent className="h-[300px] min-w-0">
                                <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={CHART_INITIAL_DIMENSION}>
                                    <BarChart data={report.trends} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                                        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: CHART_COLORS.axis }} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: CHART_COLORS.axis }} tickFormatter={(val) => formatEuroCompact(Number(val))} />
                                        <Tooltip
                                            cursor={{ fill: CHART_COLORS.cursor }}
                                            formatter={(value) => formatEuroRounded(Number(value ?? 0))}
                                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                        />
                                        <Bar dataKey="income" fill={CHART_COLORS.income} radius={[4, 4, 0, 0]} name="Income" />
                                        <Bar dataKey="expense" fill={CHART_COLORS.expense} radius={[4, 4, 0, 0]} name="Expense" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>

                        {/* Spending Breakdown */}
                        <Card className="min-w-0">
                            <CardHeader>
                                <CardTitle>Spending by Category</CardTitle>
                            </CardHeader>
                            <CardContent className="flex min-w-0 flex-col items-center justify-center">
                                {report.spending.length === 0 ? (
                                    <div className="text-ink-secondary text-sm py-8">No expenses in this timeframe.</div>
                                ) : (
                                    <>
                                        <ResponsiveContainer width="100%" height={200} minWidth={0} initialDimension={CHART_INITIAL_DIMENSION}>
                                            <PieChart>
                                                <Pie
                                                    data={report.spending}
                                                    cx="50%"
                                                    cy="50%"
                                                    innerRadius={60}
                                                    outerRadius={80}
                                                    paddingAngle={5}
                                                    dataKey="amount"
                                                    nameKey="category"
                                                >
                                                    {report.spending.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                                    ))}
                                                </Pie>
                                                <Tooltip formatter={(val?: number) => formatEuroRounded(val ?? 0)} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 mt-4 text-xs max-h-[200px] overflow-y-auto px-2">
                                            {report.spending.map((item) => (
                                                <div key={item.category} className="flex items-center gap-1.5 min-w-0">
                                                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                                                    <span className="text-ink-secondary truncate flex-shrink min-w-0">{item.category}</span>
                                                    <span className="font-medium whitespace-nowrap ml-auto">{formatEuroRounded(item.amount)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* Balance Over Time */}
                    <Card className="min-w-0">
                        <CardHeader>
                            <CardTitle>Balance Over Time</CardTitle>
                        </CardHeader>
                        <CardContent className="h-[260px] min-w-0">
                            <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={CHART_INITIAL_DIMENSION}>
                                <AreaChart data={report.balance} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor={CHART_COLORS.brand} stopOpacity={0.25} />
                                            <stop offset="100%" stopColor={CHART_COLORS.brand} stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: CHART_COLORS.axis }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: CHART_COLORS.axis }} tickFormatter={(val) => formatEuroCompact(Number(val))} />
                                    <ReferenceLine y={0} stroke={CHART_COLORS.cursor} />
                                    <Tooltip
                                        formatter={(value) => [formatEuroRounded(Number(value ?? 0)), 'Balance']}
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="balance"
                                        stroke={CHART_COLORS.brand}
                                        strokeWidth={2}
                                        fill="url(#balanceFill)"
                                        dot={{ r: 3, fill: CHART_COLORS.brand, strokeWidth: 0 }}
                                        activeDot={{ r: 4 }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>

                    {/* Drilldown */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Top Expenses</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {report.drilldown.length === 0 ? (
                                <div className="text-sm text-ink-secondary">No expenses to show.</div>
                            ) : (
                                <div className="space-y-3">
                                    {report.drilldown.map(item => (
                                        <div key={item.id} className="flex items-center justify-between border-b border-border/60 pb-2 last:border-0 last:pb-0">
                                            <div>
                                                <p className="text-sm font-medium text-ink">{item.name}</p>
                                                <p className="flex items-center gap-1.5 text-xs text-ink-secondary">
                                                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: item.categoryColor }} />
                                                    <span>{item.categoryName}</span>
                                                    <span className="text-ink-muted">·</span>
                                                    <span>{formatDayLabel(item.date)}</span>
                                                </p>
                                            </div>
                                            <span className="font-mono text-sm font-semibold tabular-nums text-ink">{formatEuroRounded(item.amount)}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </>
            )}
        </div>
    );
}
