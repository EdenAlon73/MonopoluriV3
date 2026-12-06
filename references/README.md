# Investments UI & Visual Design References

Curated, visually verified late-2026 UI references from leading consumer investing apps, neobanks with built-in investing, and modern personal finance platforms — organized by the core flows needed for adding investments to **MonopoluriV3**.

> **Quick Visual Browsing:** Open [`gallery.html`](./gallery.html) directly in your browser to browse all **38 curated screenshots** with category, light/dark, and mobile/desktop filters plus click-to-zoom lightbox notes.

---

## Folder Structure

```text
references/
├── README.md                              # This guide + pattern takeaways for MonopoluriV3
├── gallery.html                           # Offline-friendly interactive visual reference board
└── investments-ui/
    ├── 01-portfolio-overview/             # 11 screens — portfolio hero, holdings, allocation, benchmarks
    ├── 02-stock-detail-and-analysis/      # 8 screens  — stock charts, metrics, time-series analysis
    ├── 03-add-remove-funds-and-trading/   # 8 screens  — deposit/withdraw cash, buy/sell, recurring invest
    ├── 04-market-and-discovery/           # 6 screens  — indices, movers, watchlists, discover, news
    └── 05-bank-and-invest-integration/    # 5 screens  — unifying banking, cash, goals & investments
```

---

## Top Matches for MonopoluriV3's Visual Language

MonopoluriV3 uses a calm, high-clarity light-mode aesthetic (`#f6f7f9` cool-gray canvas, `#ffffff` elevated cards, `#0073ea` brand blue, `#059669` emerald gain green, `#e2445c` coral red, Manrope + IBM Plex Mono). If you want to start with the **closest visual fit**, look at these five first:

1. **Copilot Money** (`01-portfolio-overview/copilot-investments-overview-mobile.jpg`) — Almost identical blue-and-white card hierarchy: crisp balance card, smooth area line chart with `1W–1Y` pills, horizontal "Your top movers today" mini sparkline cards, and grouped accounts list.
2. **Monarch Money** (`01-portfolio-overview/monarch-portfolio-vs-sp500-tablet.jpg`) — Best desktop/tablet light-mode portfolio layout: `+ Add Holding` primary CTA, dual-line **Portfolio vs. S&P 500** comparison chart, and a clean tabular holdings grid (`Security | Price | Quantity | Value | Weight | Past 3 Months`).
3. **Public.com** (`02-stock-detail-and-analysis/public-stock-detail-metrics-mobile.jpg` & `01-portfolio-overview/public-portfolio-dashboard-tablet.jpg`) — Best-in-class typography, `Price | Market cap | P/E ratio` chart tabs, clear "Your position" summary tiles, and a floating `Buying Power + Trade` action bar.
4. **Wealthsimple** (`01-portfolio-overview/wealthsimple-holdings-list-mobile.jpg`) — Ultra-clean light-mode holdings list with horizontal asset-class filter pills (`Stocks`, `ETFs`, `Crypto`, `CAD`, `USD`), share quantities, and calm gain/loss badges.
5. **SoFi & Cash App** (`05-bank-and-invest-integration/sofi-unified-bank-and-invest-tablet.jpg` & `cashapp-money-hub-cash-savings-stocks-mobile.jpg`) — Best blueprints for integrating an **Investments** section right alongside existing **Banking / Cash / Goals / Net Worth** views.

---

## Curated Screen Catalog

### 1. Portfolio Overview (`investments-ui/01-portfolio-overview/`)

| File | App | Theme / Layout | Key UI Patterns to Study |
| --- | --- | --- | --- |
| `copilot-investments-overview-mobile.jpg` | Copilot Money | Light · Mobile | Hero balance card + live estimate label, `1W–1Y` range pills, horizontal **Top Movers** mini sparkline cards, grouped accounts list |
| `copilot-investments-benchmark-tablet.jpg` | Copilot Money | Dark · Tablet/Desktop | Multi-column portfolio + benchmark view |
| `monarch-portfolio-vs-sp500-tablet.jpg` | Monarch Money | Light · Tablet/Desktop | `+ Add Holding` CTA, **Portfolio vs. S&P 500** dual-line chart, holdings table with asset-class filter & allocation weight column |
| `monarch-portfolio-vs-sp500-mobile.jpg` | Monarch Money | Light · Mobile | Mobile version of dual-line benchmark comparison chart + clean holdings rows |
| `wealthsimple-holdings-list-mobile.jpg` | Wealthsimple | Light · Mobile | Asset-class filter pills (`Stocks / ETFs / Crypto / Currency`) + crisp ticker rows with share counts & green/red P&L |
| `public-portfolio-dashboard-tablet.jpg` | Public.com | Light · Tablet/Desktop | Segmented chart modes (`Holdings \| Returns \| Account value \| Allocation`) + clean positions list |
| `freetrade-portfolio-chart-mobile.jpg` | Freetrade | Light · Mobile | Account pill selector, total value + total return, area chart (`1D–MAX`), `Shares \| Treasury \| Funds` tabs |
| `freetrade-portfolio-sidebar-tablet.jpg` | Freetrade | Light · Tablet/Desktop | Persistent left nav rail + portfolio chart & holdings (matches MonopoluriV3's `Shell` layout) |
| `fidelity-positions-table-mobile.jpg` | Fidelity | Light · Mobile | Dense, scannable multi-account positions table (`Symbol \| Last \| Chg \| $ Ttl G/L`) |
| `robinhood-portfolio-allocation-mobile.jpg` | Robinhood | Dark · Mobile | Clean **donut allocation breakdown** with center total & color-coded category legend |
| `trading212-portfolio-cash-split-mobile.jpg` | Trading 212 | Dark · Mobile | Explicit `Invested` vs. `Cash` vs. `Spending Pot` split cards above trending holdings |

### 2. Stock Detail & Analysis Over Time (`investments-ui/02-stock-detail-and-analysis/`)

| File | App | Theme / Layout | Key UI Patterns to Study |
| --- | --- | --- | --- |
| `public-stock-detail-metrics-mobile.jpg` | Public.com | Light · Mobile | Metric switcher (`Price \| Market cap \| P/E ratio \| Revenue multiple`), clean chart, `Your position` cards, sticky `Buying Power + Trade` CTA |
| `public-stock-detail-tablet.jpg` | Public.com | Light · Tablet/Desktop | Wide-screen stock detail & interactive performance curve |
| `fidelity-performance-benchmarks-tablet.jpg` | Fidelity | Light · Tablet/Desktop | `Balances` (`Available to trade / Settled cash / Available to withdraw`), recent trade activity cards, **Return vs. Benchmark table** (`1D–All`), and **Asset Allocation** donut |
| `traderepublic-minimal-stock-chart-mobile.jpg` | Trade Republic | Light · Mobile | Swiss minimalism: logo + price + `% delta` + `1T–Max` pills + pure high-contrast line chart |
| `freetrade-asset-detail-buy-sell-tablet.jpg` | Freetrade | Light · Tablet/Desktop | Sidebar + asset performance chart + prominent side-by-side `BUY` and `SELL` actions |
| `trading212-stock-detail-position-mobile.jpg` | Trading 212 | Dark · Mobile | Gradient area chart, 24/5 market status badge, compact **Your investment** summary card right below chart |
| `public-yield-projection-bars-mobile.jpg` | Public.com | Light · Mobile | **Multi-year growth projection bar chart** (`2026–2030`) + annual income breakdown |
| `tradingview-technical-chart-mobile.jpg` | TradingView | Dark · Mobile | Advanced candlestick/technical mode with volume & overlays (reference for an optional "Pro Chart" toggle) |

### 3. Add / Remove Funds & Trading Flows (`investments-ui/03-add-remove-funds-and-trading/`)

| File | App | Theme / Layout | Key UI Patterns to Study |
| --- | --- | --- | --- |
| `cashapp-buy-stock-presets-mobile.jpg` | Cash App | Light · Mobile | Frictionless bottom sheet: order-type dropdown + quick preset chips (`$1`, `$10`, `$20`, `$50`, `$100`, `...`) + single `Next` CTA |
| `cashapp-buy-sell-performance-mobile.jpg` | Cash App | Light · Mobile | Chart + side-by-side pill buttons (`Buy` / `Sell`) + `My performance` total gain card |
| `fidelity-buy-order-keypad-mobile.jpg` | Fidelity | Light · Mobile | Structured order ticket: ticker + order type (`MARKET`), Shares/Dollars amount, inline `Estimated cost` & `Available to trade`, custom keypad |
| `fidelity-recurring-invest-confirm-mobile.jpg` | Fidelity | Light · Mobile | Clean recurring auto-invest summary card (`Symbol`, `Amount`, `Frequency`, `Day`) — pairs naturally with MonopoluriV3's existing `Recurring` feature |
| `revolut-stocks-trade-deposit-withdraw-mobile.jpg` | Revolut | Dark · Mobile | Neobank circular action cluster (`Trade`, `Add money`, `Withdraw`, `More`) right beneath portfolio balance |
| `trading212-deposit-move-withdraw-cash-mobile.jpg` | Trading 212 | Dark · Mobile | Dedicated cash funding panel: `Deposit`, `Move cash`, `Withdraw` pills + multi-currency cash balances |
| `monzo-investments-add-withdraw-mobile.jpg` | Monzo | Light · Mobile | Neobank pot view with paired `Withdraw` / `Add money` buttons, goal progress bar, and native `Stocks and Shares ISA` card |
| `wealthsimple-cash-add-transfer-mobile.jpg` | Wealthsimple | Light · Mobile | Clean light-mode funding actions (`Add`, `Transfer`, `e-Transfer`, `Pay bill`) + funding activity feed |

### 4. Current Market & Discovery (`investments-ui/04-market-and-discovery/`)

| File | App | Theme / Layout | Key UI Patterns to Study |
| --- | --- | --- | --- |
| `freetrade-discover-market-mobile.jpg` | Freetrade | Light · Mobile | Search bar, horizontal `Recently viewed` mini-sparkline cards, `Spotlight`, and `Popular this week` list |
| `freetrade-discover-market-tablet.jpg` | Freetrade | Light · Tablet/Desktop | Desktop/tablet Discover view with `Ready-made portfolios` + searchable catalog |
| `fidelity-markets-bar-plus-portfolio-mobile.jpg` | Fidelity | Light · Mobile | Compact **Markets ticker bar** (`DJIA`, `NASDAQ`, `S&P 500`) pinned cleanly above personal portfolio performance |
| `robinhood-market-indices-movers-tablet.jpg` | Robinhood | Dark · Tablet/Desktop | Category tabs (`All / Stocks / Crypto / Options`), **Market Index cards**, `Top movers`, and live chart split pane |
| `tradingview-watchlist-indices-sparklines-mobile.jpg` | TradingView | Dark · Mobile | Grouped **Indices** + **Watchlist** rows with inline color-coded sparklines, prices, and % changes |
| `tradingview-market-news-feed-mobile.jpg` | TradingView | Dark · Mobile | Categorized market news feed (`Top stories \| Stocks \| ETFs \| Crypto`) with affected ticker pills |

### 5. Bank + Investments Integration (`investments-ui/05-bank-and-invest-integration/`)

| File | App | Theme / Layout | Key UI Patterns to Study |
| --- | --- | --- | --- |
| `sofi-unified-bank-and-invest-tablet.jpg` | SoFi | Light · Tablet/Desktop | Unified home combining `Banking`, `Invest` (with today's delta), `Spending`, and `Net Worth` chart on one calm screen |
| `sofi-invest-home-mobile.jpg` | SoFi | Light · Mobile | Dedicated `Invest` tab with total balance, smooth curve, and sub-account cards (`Brokerage`, `Roth IRA`) |
| `cashapp-money-hub-cash-savings-stocks-mobile.jpg` | Cash App | Light · Mobile | Stacked Money Hub: `Cash balance` (`Add money / Withdraw`), `Savings`, and `Stocks` card with inline sparkline |
| `monarch-accounts-net-worth-tablet.jpg` | Monarch Money | Light · Tablet/Desktop | Category filter strip (`Net Worth \| Cash \| Investments \| Real Estate \| Loans`) over a unified timeline |
| `robinhood-banking-net-worth-mobile.jpg` | Robinhood Banking | Dark · Mobile | Combined **Net Worth** timeline splitting `Assets` vs. `Liabilities` underneath |

---

## Reusable Design Patterns for MonopoluriV3

When designing MonopoluriV3's Investments screens, these recurring best practices stand out across the top apps:

1. **Always separate Invested Value vs. Uninvested Cash (Buying Power):** Trading 212, Fidelity, Public, and Revolut make it effortless to see *how much is invested* vs. *how much cash is ready to deploy or withdraw*.
2. **Use tabular monospace numbers (`font-mono tabular-nums`) everywhere:** Prices, % deltas, share quantities, and hover scrub values should never jitter horizontally when scrubbing charts or updating live prices (MonopoluriV3 already has `--font-plex-mono` ready!).
3. **Calm semantic color hierarchy:** Keep primary balances, tickers, and list totals in neutral `--color-ink`, and reserve `--color-income` green / `--color-expense` red for performance pills, chart strokes, and P&L deltas (just like Copilot, Wealthsimple, and Public).
4. **Standardize time-range pills:** Use a consistent segmented control (`1D`, `1W`, `1M`, `3M`, `YTD`, `1Y`, `ALL`) across both portfolio-level and stock-level charts, ideally with an optional benchmark overlay toggle (`Compare vs. S&P 500`, inspired by Monarch & Fidelity).
5. **Two-click funding & trade entry:** Place `Add Funds` / `Withdraw` (or `Buy` / `Sell`) immediately beneath the balance header on mobile and in the top-right action bar on desktop, using quick preset amount chips (`$50 / $100 / $500`) plus a Shares vs. Dollars toggle inside the modal/sheet.
6. **Compact Market Strip without visual noise:** Fidelity's horizontal 3-card **Markets** bar (`S&P 500`, `NASDAQ`, `DOW`) plus Copilot's horizontal **Your Top Movers** sparkline cards give instant market awareness without turning a personal finance app into a cluttered day-trading terminal.

---

## Online UI Libraries for Ongoing Research

If you want to inspect full multi-step flows (onboarding, KYC, limit orders, empty states, error states) beyond these static references:

- **Mobbin (Finance — iOS & Web):** https://mobbin.com/browse/ios/apps?category=Finance — Best searchable catalog of full production flows for Robinhood, Revolut, Wealthsimple, Public, Monzo, Cash App, and Copilot.
- **Pageflows (Fintech User Flows):** https://pageflows.com — Video walkthroughs of depositing funds, buying stock, and portfolio management flows.
- **Refero (Web UI Reference Archive):** https://refero.design — Great specifically for desktop/web SaaS & fintech dashboard layouts.
- **Screenlane (Mobile Fintech UI):** https://screenlane.com — Curated mobile UI screenshots filterable by finance patterns and charts.
- **Dribbble (Stock & Portfolio Concepts):** https://dribbble.com/search/stock-portfolio-dashboard — Useful for experimental visual polish, card micro-interactions, and web dashboard layouts.
