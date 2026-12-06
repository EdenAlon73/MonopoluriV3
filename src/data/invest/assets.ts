import type { AssetTicker } from './marketHistory';

export type AssetCategory = 'op-fund' | 'defensive' | 'finnish-nordic' | 'global-stock';

export interface AssetDefinition {
    ticker: AssetTicker;
    name: string;
    shortName: string;
    category: AssetCategory;
    /** 1 = Calmest cash/savings, 5 = Volatile single stock */
    riskLevel: 1 | 2 | 3 | 4 | 5;
    /** Annual ongoing fee (TER) in percent — OP Index funds ~0.39%, stocks 0% ongoing */
    annualFeePct: number;
    /** Approximate annual dividend/yield % (educational reference; prices are total-return adjusted) */
    dividendYieldPct: number;
    /** Short plain-English explanation */
    plainSummary: string;
    /** Real-world OP Bank Finland context */
    opBankNote: string;
    /** Exact OP Bank product / account type tag */
    opAccountBadge: 'OP Index Fund' | 'OP Cash / Bond' | 'OP OST / AOT Stock' | 'OP ETF / ETC';
    /** Accent color for badges/charts */
    color: string;
    /** Related glossary term ids to surface */
    termIds: string[];
}

export const ASSETS: readonly AssetDefinition[] = [
    // --- OP BANK INDEX FUNDS ---
    {
        ticker: 'OP-AMERICA',
        name: 'OP-America Index (S&P 500)',
        shortName: 'OP-America',
        category: 'op-fund',
        riskLevel: 3,
        annualFeePct: 0.39,
        dividendYieldPct: 1.4,
        plainSummary: 'One fund holding the 500 largest U.S. companies, including Apple, Microsoft, and Amazon.',
        opBankNote: 'Listed in OP-mobiili as OP-Amerikka Indeksi. 0.39% fee and earns OP Owner-Customer bonuses.',
        opAccountBadge: 'OP Index Fund',
        color: '#0073ea',
        termIds: ['index-fund', 'sp500', 'diversification', 'ter'],
    },
    {
        ticker: 'OP-WORLD',
        name: 'OP-World Index (MSCI World)',
        shortName: 'OP-World',
        category: 'op-fund',
        riskLevel: 3,
        annualFeePct: 0.39,
        dividendYieldPct: 1.8,
        plainSummary: 'Spreads your money across ~1,400 large companies in 23 developed countries.',
        opBankNote: 'Listed in OP-mobiili as OP-Maailma Indeksi. A simple core fund for long-term saving.',
        opAccountBadge: 'OP Index Fund',
        color: '#2563eb',
        termIds: ['index-fund', 'diversification', 'asset-allocation'],
    },
    {
        ticker: 'OP-EUROPE',
        name: 'OP-Europe Index',
        shortName: 'OP-Europe',
        category: 'op-fund',
        riskLevel: 3,
        annualFeePct: 0.39,
        dividendYieldPct: 3.1,
        plainSummary: 'Tracks ~600 large companies across Germany, France, the Netherlands, Switzerland, and the Nordics.',
        opBankNote: 'Listed in OP-mobiili as OP-Eurooppa Indeksi. Eurozone holdings carry no EUR/USD currency swing.',
        opAccountBadge: 'OP Index Fund',
        color: '#4f46e5',
        termIds: ['index-fund', 'currency-risk', 'dividend'],
    },
    {
        ticker: 'OP-NORDIC',
        name: 'OP-Nordic Countries Index',
        shortName: 'OP-Nordic',
        category: 'op-fund',
        riskLevel: 3,
        annualFeePct: 0.39,
        dividendYieldPct: 2.8,
        plainSummary: 'Tracks major companies in Sweden, Denmark, Finland, and Norway across banks, industry, and healthcare.',
        opBankNote: 'Listed in OP-mobiili as OP-Pohjoismaat Indeksi. Regional Nordic mix alongside global funds.',
        opAccountBadge: 'OP Index Fund',
        color: '#0284c7',
        termIds: ['index-fund', 'diversification', 'sector'],
    },
    {
        ticker: 'OP-FINLAND',
        name: 'OP-Finland Index (OMX Helsinki)',
        shortName: 'OP-Finland',
        category: 'op-fund',
        riskLevel: 4,
        annualFeePct: 0.39,
        dividendYieldPct: 4.3,
        plainSummary: 'Tracks Helsinki’s 25 largest companies (Nordea, KONE, Nokia, Sampo, UPM). High dividends, small local market.',
        opBankNote: 'Listed in OP-mobiili as OP-Suomi Indeksi. Finland is under 0.3% of world stocks, so watch home bias.',
        opAccountBadge: 'OP Index Fund',
        color: '#0369a1',
        termIds: ['index-fund', 'home-bias', 'dividend'],
    },

    // --- DEFENSIVE / CASH / BONDS / GOLD ---
    {
        ticker: 'OP-EURO-CASH',
        name: 'OP-Euro Cash Fund',
        shortName: 'OP-Euro Cash',
        category: 'defensive',
        riskLevel: 1,
        annualFeePct: 0.25,
        dividendYieldPct: 2.8,
        plainSummary: 'Short-term euro money market fund. Moves slowly with ECB interest rates and rarely fluctuates.',
        opBankNote: 'Similar to OP-Euro and OP savings rates. Useful for short-term cash, though slow over decades.',
        opAccountBadge: 'OP Cash / Bond',
        color: '#059669',
        termIds: ['interest-rate', 'inflation', 'liquidity'],
    },
    {
        ticker: 'EURO-BONDS',
        name: 'Euro Gov Bond ETF',
        shortName: 'Euro Bonds',
        category: 'defensive',
        riskLevel: 2,
        annualFeePct: 0.09,
        dividendYieldPct: 2.6,
        plainSummary: 'Lends money to European governments like Germany, France, and Finland. Steadier than stocks, but drops if interest rates jump.',
        opBankNote: 'Available via OP ETFs or OP-Korkosalkku bond funds. Helps soften stock swings.',
        opAccountBadge: 'OP Cash / Bond',
        color: '#0d9488',
        termIds: ['bond', 'interest-rate', 'asset-allocation'],
    },
    {
        ticker: 'GOLD',
        name: 'Physical Gold ETC',
        shortName: 'Gold',
        category: 'defensive',
        riskLevel: 3,
        annualFeePct: 0.12,
        dividendYieldPct: 0.0,
        plainSummary: 'Tracks the euro price of physical gold. Pays no dividend, but often holds up during inflation or market stress.',
        opBankNote: 'Buyable in OP as a European Gold ETC like Xetra-Gold. Often held at 5–10% as a hedge.',
        opAccountBadge: 'OP ETF / ETC',
        color: '#d97706',
        termIds: ['inflation', 'hedge', 'etf'],
    },

    // --- FINNISH & NORDIC / EUROPEAN STOCKS ---
    {
        ticker: 'NOKIA',
        name: 'Nokia Oyj',
        shortName: 'Nokia',
        category: 'finnish-nordic',
        riskLevel: 4,
        annualFeePct: 0.0,
        dividendYieldPct: 2.6,
        plainSummary: 'Finnish telecom network maker building 5G towers and cloud gear in a tough, competitive market.',
        opBankNote: 'Nasdaq Helsinki stock. Eligible for an OP OST (Osakesäästötili) with domestic trading fees.',
        opAccountBadge: 'OP OST / AOT Stock',
        color: '#1d4ed8',
        termIds: ['ost', 'stock', 'volatility'],
    },
    {
        ticker: 'KONE',
        name: 'KONE Oyj',
        shortName: 'KONE',
        category: 'finnish-nordic',
        riskLevel: 4,
        annualFeePct: 0.0,
        dividendYieldPct: 3.4,
        plainSummary: 'Finnish elevator and escalator maker earning steady recurring income from global maintenance contracts.',
        opBankNote: 'Nasdaq Helsinki stock. Eligible for OP OST so dividends reinvest without immediate tax.',
        opAccountBadge: 'OP OST / AOT Stock',
        color: '#2563eb',
        termIds: ['ost', 'dividend', 'blue-chip'],
    },
    {
        ticker: 'NESTE',
        name: 'Neste Oyj',
        shortName: 'Neste',
        category: 'finnish-nordic',
        riskLevel: 5,
        annualFeePct: 0.0,
        dividendYieldPct: 2.5,
        plainSummary: 'Finnish renewable diesel and aviation fuel producer. Big clean-energy upswings and sharp drops when margins tighten.',
        opBankNote: 'Nasdaq Helsinki stock via OP OST or AOT. Moves steeply with fuel margins.',
        opAccountBadge: 'OP OST / AOT Stock',
        color: '#16a34a',
        termIds: ['volatility', 'drawdown', 'rebalancing'],
    },
    {
        ticker: 'NORDEA',
        name: 'Nordea Bank Abp',
        shortName: 'Nordea',
        category: 'finnish-nordic',
        riskLevel: 4,
        annualFeePct: 0.0,
        dividendYieldPct: 6.5,
        plainSummary: 'Largest Nordic bank, based in Helsinki, known for high annual cash dividends.',
        opBankNote: 'Common Finnish dividend stock in OP OST, avoiding immediate 25.5% dividend tax on payouts.',
        opAccountBadge: 'OP OST / AOT Stock',
        color: '#1e40af',
        termIds: ['dividend', 'ost', 'interest-rate'],
    },
    {
        ticker: 'ASML',
        name: 'ASML Holding',
        shortName: 'ASML',
        category: 'finnish-nordic',
        riskLevel: 4,
        annualFeePct: 0.0,
        dividendYieldPct: 0.9,
        plainSummary: 'Dutch chip-equipment maker and the only company building EUV machines for advanced semiconductors.',
        opBankNote: 'Amsterdam-listed Eurozone stock via OP OST or AOT, traded in euros with no USD conversion.',
        opAccountBadge: 'OP OST / AOT Stock',
        color: '#6366f1',
        termIds: ['moat', 'market-cap', 'pe-ratio'],
    },
    {
        ticker: 'NOVO',
        name: 'Novo Nordisk',
        shortName: 'Novo Nordisk',
        category: 'finnish-nordic',
        riskLevel: 4,
        annualFeePct: 0.0,
        dividendYieldPct: 1.5,
        plainSummary: 'Danish pharma leader behind diabetes and weight-loss drugs (Ozempic, Wegovy). Fast growth and high expectations.',
        opBankNote: 'Copenhagen-listed stock via OP. Sensitive to clinical news and valuation swings.',
        opAccountBadge: 'OP OST / AOT Stock',
        color: '#0ea5e9',
        termIds: ['pe-ratio', 'volatility', 'earnings'],
    },

    // --- GLOBAL HOUSEHOLD STOCKS ---
    {
        ticker: 'AAPL',
        name: 'Apple Inc.',
        shortName: 'Apple',
        category: 'global-stock',
        riskLevel: 4,
        annualFeePct: 0.0,
        dividendYieldPct: 0.5,
        plainSummary: 'Makes iPhone, Mac, and digital services, backed by loyal customers and strong cash reserves.',
        opBankNote: 'U.S. stock via OP. Exposed to EUR/USD currency moves and OP’s brokerage fee on small orders.',
        opAccountBadge: 'OP OST / AOT Stock',
        color: '#334155',
        termIds: ['market-cap', 'moat', 'currency-risk'],
    },
    {
        ticker: 'MSFT',
        name: 'Microsoft Corp.',
        shortName: 'Microsoft',
        category: 'global-stock',
        riskLevel: 4,
        annualFeePct: 0.0,
        dividendYieldPct: 0.8,
        plainSummary: 'Sells Windows, Office 365, Azure cloud, and AI software on recurring business subscriptions.',
        opBankNote: 'U.S. stock via OP, or already ~7% of OP-America Index with no separate stock brokerage fee.',
        opAccountBadge: 'OP OST / AOT Stock',
        color: '#0284c7',
        termIds: ['blue-chip', 'earnings', 'pe-ratio'],
    },
    {
        ticker: 'NVDA',
        name: 'NVIDIA Corp.',
        shortName: 'NVIDIA',
        category: 'global-stock',
        riskLevel: 5,
        annualFeePct: 0.0,
        dividendYieldPct: 0.05,
        plainSummary: 'Designs chips for gaming, data centers, and AI. Huge long-term growth with frequent 30–50% drops along the way.',
        opBankNote: 'U.S. growth stock via OP. High volatility makes small position sizes safer.',
        opAccountBadge: 'OP OST / AOT Stock',
        color: '#10b981',
        termIds: ['volatility', 'position-sizing', 'drawdown'],
    },
    {
        ticker: 'TSLA',
        name: 'Tesla Inc.',
        shortName: 'Tesla',
        category: 'global-stock',
        riskLevel: 5,
        annualFeePct: 0.0,
        dividendYieldPct: 0.0,
        plainSummary: 'Electric cars, battery storage, and self-driving tech. Price moves heavily on headlines and future promises.',
        opBankNote: 'U.S. stock via OP. One of the sharpest day-to-day movers in the S&P 500.',
        opAccountBadge: 'OP OST / AOT Stock',
        color: '#e2445c',
        termIds: ['volatility', 'fomo', 'pe-ratio'],
    },
    {
        ticker: 'KO',
        name: 'The Coca-Cola Co.',
        shortName: 'Coca-Cola',
        category: 'global-stock',
        riskLevel: 3,
        annualFeePct: 0.0,
        dividendYieldPct: 3.1,
        plainSummary: 'Sells drinks worldwide in booms and recessions alike. Steady, slow-moving dividend stock.',
        opBankNote: 'U.S. stock via OP. U.S. dividends carry 15% withholding tax under the Finland–US tax treaty.',
        opAccountBadge: 'OP OST / AOT Stock',
        color: '#dc2626',
        termIds: ['dividend', 'blue-chip', 'compound-interest'],
    },
];

export const ASSET_MAP: Record<AssetTicker, AssetDefinition> = ASSETS.reduce(
    (acc, asset) => {
        acc[asset.ticker] = asset;
        return acc;
    },
    {} as Record<AssetTicker, AssetDefinition>,
);

export const ASSET_CATEGORY_LABELS: Record<AssetCategory | 'all', string> = {
    all: 'All',
    'op-fund': 'OP Funds',
    'finnish-nordic': 'Finnish & Nordic',
    'global-stock': 'Global Stocks',
    defensive: 'Cash, Bonds & Gold',
};
