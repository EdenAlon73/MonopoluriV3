// Single source of truth for the two household members and owner attribution.
// Owner ids stored in Firestore are lowercase ('eden' | 'sivan' | 'shared'),
// but legacy/dev-mock data may carry capitalized ids — compare case-insensitively.

export type OwnerType = 'individual' | 'shared';

export const USER_PROFILES = {
    eden: { email: 'edenalon73@gmail.com', name: 'Eden', color: '#0073ea' },
    sivan: { email: 'sivanekron@gmail.com', name: 'Sivan', color: '#ffcc00' },
} as const;

export const OWNER_OPTIONS = [
    { label: 'Shared', ownerId: 'shared', ownerType: 'shared' as const },
    { label: 'Eden', ownerId: 'eden', ownerType: 'individual' as const },
    { label: 'Sivan', ownerId: 'sivan', ownerType: 'individual' as const },
];

export function userTypeFromEmail(email: string | null | undefined): 'eden' | 'sivan' {
    const normalized = (email ?? '').toLowerCase();
    if (normalized === USER_PROFILES.sivan.email) return 'sivan';
    if (normalized === USER_PROFILES.eden.email) return 'eden';
    return normalized.includes('sivan') ? 'sivan' : 'eden';
}

export function isEdenAccount(email: string | null | undefined): boolean {
    const normalized = (email ?? '').toLowerCase();
    return normalized === USER_PROFILES.eden.email || normalized.includes('eden');
}

export function ownerLabel(ownerId: string | null | undefined, ownerType: OwnerType): string {
    if (ownerType === 'shared') return 'Shared';
    const id = ownerId?.toLowerCase();
    if (id === 'eden') return 'Eden';
    if (id === 'sivan') return 'Sivan';
    return 'Individual';
}

// CSV import: tolerant parsing of free-form owner strings.
export function parseOwnerString(ownerRaw: string): { ownerType: OwnerType; ownerId: string } {
    const owner = ownerRaw.trim().toLowerCase();
    if (!owner || owner === 'shared' || owner === 'joint' || owner === 'both') {
        return { ownerType: 'shared', ownerId: 'shared' };
    }
    if (owner.includes('eden')) {
        return { ownerType: 'individual', ownerId: 'eden' };
    }
    if (owner.includes('sivan')) {
        return { ownerType: 'individual', ownerId: 'sivan' };
    }
    return { ownerType: 'individual', ownerId: 'individual' };
}

// The multi-step transaction form tracks owner by display label.
export type OwnerFormLabel = 'Shared' | 'Eden' | 'Sivan';

export function ownerIdToFormLabel(ownerId: string | null | undefined): OwnerFormLabel {
    const id = ownerId?.toLowerCase();
    if (id === 'eden') return 'Eden';
    if (id === 'sivan') return 'Sivan';
    return 'Shared';
}

export function formLabelToOwner(label: OwnerFormLabel): { ownerId: string; ownerType: OwnerType } {
    if (label === 'Shared') return { ownerId: 'shared', ownerType: 'shared' };
    return { ownerId: label.toLowerCase(), ownerType: 'individual' };
}
