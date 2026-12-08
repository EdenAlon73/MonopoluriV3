// Shared currency/date display formatting. The app is EUR-based and uses a
// single fixed locale so amounts and dates render identically for both users
// (and in CSV exports) regardless of browser locale.
export const APP_LOCALE = 'en-IE';

export function formatEuro(amount: number): string {
    const normalized = Math.abs(amount) < 0.005 ? 0 : amount;
    const formatted = Math.abs(normalized).toLocaleString(APP_LOCALE, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return normalized < 0 ? `-€${formatted}` : `€${formatted}`;
}

// "€5,794" — whole-euro amounts for stat cards and chart tooltips.
export function formatEuroRounded(amount: number): string {
    return new Intl.NumberFormat(APP_LOCALE, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(amount);
}

// "€5.8K" — compact amounts for chart axis ticks.
export function formatEuroCompact(amount: number): string {
    const normalized = Object.is(amount, -0) ? 0 : amount;
    const formatted = new Intl.NumberFormat(APP_LOCALE, {
        notation: 'compact',
        maximumFractionDigits: 1,
    }).format(Math.abs(normalized));
    return normalized < 0 ? `-€${formatted}` : `€${formatted}`;
}

export function formatSignedEuro(type: 'income' | 'expense', amount: number): string {
    return `${type === 'income' ? '+' : '-'}${formatEuro(Math.abs(amount))}`;
}

// "Tue, 1 Jul" — used for date group headers in lists.
export function formatDayLabel(isoDate: string): string {
    const date = new Date(isoDate + 'T00:00:00');
    if (Number.isNaN(date.getTime())) return isoDate;
    return date.toLocaleDateString(APP_LOCALE, { weekday: 'short', day: 'numeric', month: 'short' });
}

// "Jul 2026" — compact month label.
export function formatShortMonthLabel(isoOrMonthKey: string): string {
    const normalized = /^\d{4}-\d{2}$/.test(isoOrMonthKey) ? `${isoOrMonthKey}-01` : isoOrMonthKey;
    const date = new Date(normalized + 'T00:00:00');
    if (Number.isNaN(date.getTime())) return isoOrMonthKey;
    return date.toLocaleDateString(APP_LOCALE, { month: 'short', year: 'numeric' });
}
