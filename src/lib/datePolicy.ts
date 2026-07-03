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
