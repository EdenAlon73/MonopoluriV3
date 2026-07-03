// Date-basis invariant: this module intentionally uses LOCAL wall-clock time to
// decide "today" / "current month" (user-facing policy), while recurringEngine
// uses Date.UTC purely as overflow-safe calendar arithmetic on parsed ISO parts.
// The two never exchange Date objects — only ISO 'YYYY-MM-DD' strings — so there
// is no timezone/DST skew between them. Keep it that way.
import { APP_LOCALE } from '@/lib/format';

export type MonthOption = {
    value: string;
    label: string;
    count: number;
};

function pad2(value: number): string {
    return String(value).padStart(2, '0');
}

export function toLocalIsoDate(date: Date = new Date()): string {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getCurrentMonthKey(date: Date = new Date()): string {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function getCurrentMonthStartIsoDate(date: Date = new Date()): string {
    return `${getCurrentMonthKey(date)}-01`;
}

export function getCurrentMonthEndIsoDate(date: Date = new Date()): string {
    const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    return toLocalIsoDate(end);
}

export function getMonthKeyFromIsoDate(isoDate: string): string | null {
    const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(isoDate);
    return match ? `${match[1]}-${match[2]}` : null;
}

export function monthKeyToLabel(monthKey: string): string {
    const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
    if (!match) return monthKey;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
    return date.toLocaleDateString(APP_LOCALE, { month: 'long', year: 'numeric' });
}

export function isVisibleTransactionDate(isoDate: string, today: Date = new Date()): boolean {
    return Boolean(isoDate) && isoDate <= getCurrentMonthEndIsoDate(today);
}

export function isDateAfterCurrentMonth(isoDate: string, today: Date = new Date()): boolean {
    return Boolean(isoDate) && isoDate > getCurrentMonthEndIsoDate(today);
}

export type RelativeDeadline = { label: string; tone: 'normal' | 'warning' | 'overdue' };

// Humanized goal deadline: "Due in 30 days" / "Due tomorrow" / "Overdue by 3 days".
export function formatRelativeDeadline(deadlineIso: string, today: Date = new Date()): RelativeDeadline {
    const deadline = new Date(deadlineIso + 'T00:00:00');
    if (Number.isNaN(deadline.getTime())) return { label: `Due ${deadlineIso}`, tone: 'normal' };
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const diffDays = Math.round((deadline.getTime() - startOfToday.getTime()) / 86_400_000);

    if (diffDays < 0) {
        const days = -diffDays;
        return { label: `Overdue by ${days} day${days === 1 ? '' : 's'}`, tone: 'overdue' };
    }
    if (diffDays === 0) return { label: 'Due today', tone: 'warning' };
    if (diffDays === 1) return { label: 'Due tomorrow', tone: 'warning' };
    if (diffDays < 7) return { label: `Due in ${diffDays} days`, tone: 'warning' };
    if (diffDays <= 90) return { label: `Due in ${diffDays} days`, tone: 'normal' };
    const months = Math.round(diffDays / 30.44);
    return { label: `Due in ${months} months`, tone: 'normal' };
}

export function minIsoDate(a: string, b: string): string {
    if (!a) return b;
    if (!b) return a;
    return a < b ? a : b;
}

export function buildVisibleMonthOptions(dates: string[], today: Date = new Date()): MonthOption[] {
    const currentMonthKey = getCurrentMonthKey(today);
    const months = new Map<string, MonthOption>();

    months.set(currentMonthKey, {
        value: currentMonthKey,
        label: monthKeyToLabel(currentMonthKey),
        count: 0,
    });

    for (const date of dates) {
        if (!isVisibleTransactionDate(date, today)) continue;
        const value = getMonthKeyFromIsoDate(date);
        if (!value) continue;
        if (!months.has(value)) {
            months.set(value, {
                value,
                label: monthKeyToLabel(value),
                count: 0,
            });
        }
        const entry = months.get(value);
        if (entry) entry.count += 1;
    }

    return Array.from(months.values()).sort((a, b) => b.value.localeCompare(a.value));
}
