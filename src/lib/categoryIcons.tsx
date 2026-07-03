import {
    Banknote,
    Briefcase,
    Car,
    Clapperboard,
    Gift,
    HeartPulse,
    Home,
    MoreHorizontal,
    Package,
    Plane,
    Repeat,
    ShieldCheck,
    ShoppingBag,
    ShoppingCart,
    Sparkles,
    Undo2,
    UtensilsCrossed,
    Zap,
    type LucideIcon,
} from "lucide-react";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
    salary: Banknote,
    freelance: Briefcase,
    gift: Gift,
    refunds: Undo2,
    other: MoreHorizontal,
    housing: Home,
    food: UtensilsCrossed,
    groceries: ShoppingCart,
    insurance: ShieldCheck,
    subscriptions: Repeat,
    transport: Car,
    travel: Plane,
    shopping: ShoppingBag,
    utilities: Zap,
    entertainment: Clapperboard,
    health: HeartPulse,
    "personal-care": Sparkles,
    misc: Package,
};

export function getCategoryIcon(id: string | undefined | null): LucideIcon {
    if (!id) return Package;
    return CATEGORY_ICONS[id] ?? Package;
}

// Per-category colors, shared by the transactions list, wizard, and the
// analytics pie so every surface stays in sync. The EXPENSE set is designed
// for maximum hue separation (they appear together in the pie chart) —
// roughly one hue family per category, ordered so the typically-largest
// categories are the most distinct. Every value must stay dark enough to
// read as badge text on its 10% tint over white.
export const CATEGORY_COLORS: Record<string, string> = {
    // income (never in the expense pie, so hue overlap is fine)
    salary: "#2B8A3E", // green
    freelance: "#1971C2", // blue
    gift: "#7048E8", // violet
    refunds: "#099268", // teal
    other: "#64748B", // slate
    // expenses — one distinct hue each
    housing: "#E03131", // red (anchor — usually the biggest slice)
    shopping: "#D6336C", // magenta
    groceries: "#2F9E44", // green
    food: "#F76707", // orange (Dining Out)
    travel: "#1C7ED6", // blue
    health: "#0B7285", // dark cyan
    utilities: "#B8860B", // dark gold
    entertainment: "#9C36B5", // purple
    transport: "#0CA678", // teal
    subscriptions: "#9A6324", // brown
    "personal-care": "#66A80F", // olive-lime
    insurance: "#3B5BDB", // indigo
    misc: "#868E96", // gray (neutral filler)
};

const FALLBACK_COLOR = "#71717A";

export function getCategoryColor(id: string | undefined | null): string {
    if (!id) return FALLBACK_COLOR;
    return CATEGORY_COLORS[id] ?? FALLBACK_COLOR;
}

