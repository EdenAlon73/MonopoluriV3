export interface GlossaryTerm {
    id: string;
    en: string;
    he: string;
    category: 'basics' | 'funds' | 'metrics' | 'strategy' | 'finland-op';
    /** Short plain-English definition */
    simpleDefinition: string;
    /** Everyday example */
    analogy: string;
}

export const GLOSSARY_TERMS: readonly GlossaryTerm[] = [
    // --- BASICS ---
    {
        id: 'portfolio',
        en: 'Portfolio',
        he: 'תיק השקעות',
        category: 'basics',
        simpleDefinition: 'All your investments plus the uninvested cash in your account.',
        analogy: 'A backpack with two pockets: spending cash in front, investments in the back.',
    },
    {
        id: 'stock',
        en: 'Stock / Share',
        he: 'מניה',
        category: 'basics',
        simpleDefinition: 'A small piece of ownership in a company. If profits grow, your share usually becomes worth more.',
        analogy: 'Owning a slice of a neighborhood pizza shop that gets busier every year.',
    },
    {
        id: 'bond',
        en: 'Bond',
        he: 'אגרת חוב (אג"ח)',
        category: 'basics',
        simpleDefinition: 'A loan to a government or company that pays you regular interest and returns your money later.',
        analogy: 'Lending €100 to a friend who pays €3 a year and returns the €100 at the end.',
    },
    {
        id: 'return',
        en: 'Total Return',
        he: 'תשואה כוללת',
        category: 'basics',
        simpleDefinition: 'Your total gain or loss, including price changes and dividends, shown in € or %.',
        analogy: 'A hike tracker showing how high you climbed from the start.',
    },
    {
        id: 'unrealized-gain',
        en: 'Unrealized Gain / Loss',
        he: 'רווח / הפסד על הנייר',
        category: 'basics',
        simpleDefinition: 'A gain or loss on investments you still hold. It becomes real and taxable only when you sell.',
        analogy: 'Your apartment rises €20,000 in value, but you do not hold that cash until you sell.',
    },
    {
        id: 'dividend',
        en: 'Dividend',
        he: 'דיבידנד',
        category: 'basics',
        simpleDefinition: 'A share of a company’s profit paid to owners in cash, usually quarterly or once a year.',
        analogy: 'Picking apples from a tree each fall without cutting down the tree.',
    },
    {
        id: 'liquidity',
        en: 'Liquidity',
        he: 'נזילות',
        category: 'basics',
        simpleDefinition: 'How fast you can turn an investment into cash without taking a discount.',
        analogy: 'Cash in your wallet is instant; an apartment takes months to sell.',
    },
    {
        id: 'inflation',
        en: 'Inflation',
        he: 'אינפלציה',
        category: 'basics',
        simpleDefinition: 'Rising everyday prices that reduce what €100 of idle cash can buy over time.',
        analogy: 'A slow leak in a bike tire. Leave €100 untouched for 10 years and it buys fewer groceries.',
    },
    {
        id: 'interest-rate',
        en: 'Interest Rate',
        he: 'ריבית',
        category: 'basics',
        simpleDefinition: 'The cost of borrowing money or the yield on savings, steered by central banks like the ECB and Fed.',
        analogy: 'Gravity for markets. Higher rates make borrowing costlier and pull harder on stock and bond prices.',
    },
    {
        id: 'bull-market',
        en: 'Bull Market',
        he: 'שוק שורי',
        category: 'basics',
        simpleDefinition: 'A stretch where stock prices rise 20% or more and investor mood turns upbeat.',
        analogy: 'A bull thrusts its horns up. Most stocks rise together.',
    },
    {
        id: 'bear-market',
        en: 'Bear Market',
        he: 'שוק דובי',
        category: 'basics',
        simpleDefinition: 'A stretch where stocks fall 20% or more from recent highs and news turns gloomy.',
        analogy: 'A bear swipes its paw down. Scary in the moment, often cheaper for long-term buyers.',
    },

    // --- FUNDS & INDICES ---
    {
        id: 'index-fund',
        en: 'Index Fund',
        he: 'קרן מחקה מדד',
        category: 'funds',
        simpleDefinition: 'A low-fee fund that owns every company in an index like the S&P 500 instead of trying to pick winners.',
        analogy: 'Buying the whole haystack instead of looking for one needle.',
    },
    {
        id: 'etf',
        en: 'ETF (Exchange-Traded Fund)',
        he: 'קרן סל (ETF)',
        category: 'funds',
        simpleDefinition: 'A basket of stocks or bonds that trades on a stock exchange during the day like a single stock.',
        analogy: 'A pre-packed fruit basket at the market. One scan gets you apples, berries, and oranges.',
    },
    {
        id: 'sp500',
        en: 'S&P 500',
        he: 'מדד S&P 500',
        category: 'funds',
        simpleDefinition: 'An index of the 500 largest public U.S. companies, widely used as a market yardstick.',
        analogy: 'The top football league of U.S. companies. Fading firms drop out and rising ones move up.',
    },
    {
        id: 'benchmark',
        en: 'Benchmark',
        he: 'מדד ייחוס',
        category: 'funds',
        simpleDefinition: 'A standard index like the S&P 500 that you compare your portfolio against.',
        analogy: 'A pace runner in a marathon showing how your speed compares to the field.',
    },
    {
        id: 'ter',
        en: 'Expense Ratio / Fee (TER)',
        he: 'דמי ניהול שנתיים',
        category: 'funds',
        simpleDefinition: 'The annual percentage a fund charges (0.39% for OP index funds vs. ~1.8% for active funds).',
        analogy: 'A pinhole in a bucket. 0.3% barely drips; 2% drains thousands over a decade.',
    },
    {
        id: 'sector',
        en: 'Sector',
        he: 'סקטור / ענף',
        category: 'funds',
        simpleDefinition: 'A group of companies in the same business, such as Tech, Healthcare, Energy, or Banking.',
        analogy: 'Supermarket aisles. If the Tech aisle has a bad month, Healthcare or Food may stay calm.',
    },

    // --- METRICS & RISK ---
    {
        id: 'volatility',
        en: 'Volatility',
        he: 'תנודתיות',
        category: 'metrics',
        simpleDefinition: 'How fast and far a price swings up and down. High volatility means a bumpier ride, not always a bad business.',
        analogy: 'A calm Finnish lake (Cash Fund) vs. a rollercoaster at Linnanmäki (Tesla or NVIDIA).',
    },
    {
        id: 'drawdown',
        en: 'Drawdown',
        he: 'ירידה מהשיא',
        category: 'metrics',
        simpleDefinition: 'How far an investment has dropped from its recent peak before bouncing back.',
        analogy: 'A brief downhill dip on a long mountain trail.',
    },
    {
        id: 'pe-ratio',
        en: 'P/E Ratio',
        he: 'מכפיל רווח',
        category: 'metrics',
        simpleDefinition: 'Share price divided by yearly profit per share. Shows how much investors pay for each euro of profit.',
        analogy: 'A lemonade stand earning €100/year priced at €1,500 has a P/E of 15 (15 years of profit).',
    },
    {
        id: 'market-cap',
        en: 'Market Cap',
        he: 'שווי שוק',
        category: 'metrics',
        simpleDefinition: 'The total value of all a company’s shares combined (Share Price × Total Shares).',
        analogy: 'The price tag to buy the whole company at once.',
    },
    {
        id: 'earnings',
        en: 'Earnings Report',
        he: 'דוח רווחים רבעוני',
        category: 'metrics',
        simpleDefinition: 'A quarterly update on revenue, profit, and outlook for the months ahead.',
        analogy: 'Report card day. Stocks move on whether results beat expectations, not just whether they passed.',
    },
    {
        id: 'currency-risk',
        en: 'Currency Risk (FX)',
        he: 'סיכון מטבע',
        category: 'metrics',
        simpleDefinition: 'When you buy a U.S. stock in euros, your return also shifts as the dollar rises or falls against the euro.',
        analogy: 'Measuring height on a floating boat. Both your growth and the tide move the number.',
    },
    {
        id: 'blue-chip',
        en: 'Blue-Chip Stock',
        he: 'מניית "בלו צ׳יפ" (חברה מבוססת)',
        category: 'metrics',
        simpleDefinition: 'A large, established, profitable company with a long track record, like Microsoft, KONE, or Coca-Cola.',
        analogy: 'An old oak tree that handles storms better than a young sapling.',
    },
    {
        id: 'moat',
        en: 'Economic Moat',
        he: 'חפיר כלכלי (יתרון תחרותי)',
        category: 'metrics',
        simpleDefinition: 'A lasting edge like patents, brand loyalty, or unique tech (such as ASML) that rivals struggle to copy.',
        analogy: 'A castle moat keeping competing knights away from your profits.',
    },

    // --- STRATEGY & PSYCHOLOGY ---
    {
        id: 'diversification',
        en: 'Diversification',
        he: 'פיזור סיכונים',
        category: 'strategy',
        simpleDefinition: 'Spreading your money across many companies, countries, and asset types so one miss cannot sink you.',
        analogy: 'Splitting eggs across several baskets so one trip does not ruin breakfast.',
    },
    {
        id: 'compound-interest',
        en: 'Compound Interest',
        he: 'ריבית דריבית',
        category: 'strategy',
        simpleDefinition: 'Earning returns on your original deposit plus the returns it already generated.',
        analogy: 'A snowball rolling down a long hill, picking up more snow on every turn.',
    },
    {
        id: 'dca',
        en: 'Dollar-Cost Averaging (DCA)',
        he: 'מיצוע עלויות (השקעה קבועה)',
        category: 'strategy',
        simpleDefinition: 'Investing a set euro amount on a fixed schedule, buying more shares when cheap and fewer when pricey.',
        analogy: 'Spending €50 on coffee beans every month. You get extra bags whenever they go on sale.',
    },
    {
        id: 'rebalancing',
        en: 'Rebalancing',
        he: 'איזון תיק מחדש',
        category: 'strategy',
        simpleDefinition: 'Trimming holdings that grew too large and shifting money back into your target mix.',
        analogy: 'Pruning an overgrown plant so it does not shade out the rest of the garden.',
    },
    {
        id: 'asset-allocation',
        en: 'Asset Allocation',
        he: 'הקצאת נכסים',
        category: 'strategy',
        simpleDefinition: 'How you split money between growth assets (stocks, funds) and steadier cushions (cash, bonds, gold).',
        analogy: 'A smoothie mix: 80% fruit for energy, 20% yogurt to keep it smooth.',
    },
    {
        id: 'position-sizing',
        en: 'Position Sizing',
        he: 'גודל פוזיציה',
        category: 'strategy',
        simpleDefinition: 'Choosing how much of your portfolio to put in one idea so a single miss stays manageable.',
        analogy: 'Chili in soup. A pinch wakes it up; the whole jar ruins dinner.',
    },
    {
        id: 'fomo',
        en: 'FOMO (Chasing Hype)',
        he: 'פחד להחמיץ (FOMO)',
        category: 'strategy',
        simpleDefinition: 'Buying a hot stock because everyone talks about it, often right near a short-term peak.',
        analogy: 'Switching to a faster supermarket line right before it stalls.',
    },
    {
        id: 'home-bias',
        en: 'Home Bias',
        he: 'הטיית ביתיות',
        category: 'strategy',
        simpleDefinition: 'Putting too much money into local companies simply because the names feel familiar.',
        analogy: 'Only eating on your own street when the whole city has great kitchens.',
    },
    {
        id: 'hedge',
        en: 'Hedge',
        he: 'גידור סיכונים',
        category: 'strategy',
        simpleDefinition: 'A small holding like gold or cash that often holds steady or rises when stocks fall.',
        analogy: 'Packing an umbrella in Helsinki. Light to carry, helpful in a sudden downpour.',
    },

    // --- FINLAND & OP BANK SPECIFIC ---
    {
        id: 'ost',
        en: 'Equity Savings Account (OST)',
        he: 'חשבון חיסכון למניות (OST פיני)',
        category: 'finland-op',
        simpleDefinition: 'Finland’s Osakesäästötili in OP Bank (up to €100k deposits). Trade stocks and reinvest dividends tax-free until you withdraw.',
        analogy: 'A greenhouse for stocks. Taxes wait outside until you bring profits out.',
    },
    {
        id: 'aot',
        en: 'Book-Entry Account (AOT)',
        he: 'חשבון ניירות ערך רגיל (AOT)',
        category: 'finland-op',
        simpleDefinition: 'Standard Finnish brokerage account (Arvo-osuustili) for ETFs, funds, and stocks. Profits and dividends are taxed in the year realized.',
        analogy: 'An open garden that holds any fund or stock, with tax settled each year you sell.',
    },
    {
        id: 'capital-gains-tax',
        en: 'Capital Gains Tax (Finland)',
        he: 'מס רווחי הון',
        category: 'finland-op',
        simpleDefinition: 'Finland taxes investment profits at 30% (34% above €30,000/year) when you sell at a profit or withdraw from OST.',
        analogy: 'Paying tax only at checkout lets more money keep compounding while you hold.',
    },
    {
        id: 'op-bonus',
        en: 'OP Owner-Customer Bonus',
        he: 'בונוס לקוח בעלים (בנק OP)',
        category: 'finland-op',
        simpleDefinition: 'OP Bank pays owner-customers yearly bonuses on fund balances (including OP Index Funds) that offset bank and insurance fees.',
        analogy: 'Like S-Bonus at Prisma, earned automatically on your OP funds.',
    },
];

export const GLOSSARY_MAP: Record<string, GlossaryTerm> = GLOSSARY_TERMS.reduce(
    (acc, t) => {
        acc[t.id] = t;
        return acc;
    },
    {} as Record<string, GlossaryTerm>,
);
