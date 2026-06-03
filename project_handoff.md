# StockSim — Full Project Handoff Document

> **Purpose**: This document gives a new Antigravity agent everything it needs to continue work on this project without re-reading every file.

---

## 1. What Is This Project?

**StockSim** is a full-stack **stock market simulator** web app. Users can:
- Register/login with JWT authentication
- View live stock prices (US & Indian markets)
- Search for stocks by name or ticker
- Buy/Sell stocks with a virtual wallet (paper trading)
- Track portfolio holdings with live P&L
- Maintain a personal watchlist
- View interactive candlestick charts
- Read market news (US via Finnhub, India via Yahoo Finance)
- Toggle between **US** and **India** market regions globally

---

## 2. Tech Stack

### Backend — Python/Flask
| Component | Technology |
|---|---|
| Framework | Flask |
| Database | MySQL via `pymysql` + SQLAlchemy ORM |
| Auth | JWT (`flask-jwt-extended`) |
| Stock Data | `yfinance` (prices, history, Indian news) + Finnhub API (US news) |
| Search | Yahoo Finance `query2` REST endpoint |
| CORS | `flask-cors` |

### Frontend — React/Vite
| Component | Technology |
|---|---|
| Framework | React 18 (Vite bundler) |
| Routing | `react-router-dom` |
| HTTP | `axios` |
| Notifications | `react-hot-toast` |
| Charts (Indian) | `lightweight-charts` v5 (native candlestick) |
| Charts (US) | TradingView embedded iframe widget |
| Styling | Tailwind CSS (dark slate theme) |

---

## 3. Project Structure

```
d:\stocksp\
├── backend\
│   ├── app.py                    # Flask app entry, registers blueprints
│   ├── database.py               # SQLAlchemy db instance
│   ├── models\
│   │   ├── user.py               # User model (username, email, password, wallet_balance, initial_balance)
│   │   ├── holding.py            # Holding model (user_id, stock_symbol, quantity, average_price)
│   │   ├── transaction.py        # Transaction model (user_id, stock_symbol, type, quantity, price, created_at)
│   │   └── watchlist.py          # Watchlist model (user_id, symbol)
│   ├── routes\
│   │   ├── auth_routes.py        # /register, /login
│   │   ├── stock_routes.py       # /stock/<symbol>, /stock/search/<q>, /stock/history/<s>, /stock/news, /stock/portfolio, /stock/transactions
│   │   ├── trade_routes.py       # /trade/buy, /trade/sell
│   │   └── watchlist_routes.py   # /watchlist/add, /watchlist/remove, /watchlist/list
│   ├── services\
│   │   └── stock_service.py      # get_stock_price(), search_stocks(), get_stock_history(), get_market_news()
│   └── venv\                     # Python virtual environment
│
├── frontend\
│   ├── src\
│   │   ├── App.jsx               # React Router: /, /login, /register, /transactions, /portfolio, /market
│   │   ├── main.jsx              # App mount with BrowserRouter + Toaster
│   │   ├── index.css             # Global styles
│   │   ├── components\
│   │   │   ├── Navbar.jsx        # Top nav with region toggle (US 🇺🇸 / India 🇮🇳), logout
│   │   │   ├── ChartModal.jsx    # Hybrid chart: TradingView iframe (US) / lightweight-charts candlestick (India)
│   │   │   ├── StockChart.jsx    # Unused legacy component
│   │   │   ├── TradeModal.jsx    # Buy/Sell modal
│   │   │   ├── StockCard.jsx     # Unused legacy component
│   │   │   └── PortfolioCard.jsx # Unused legacy component
│   │   └── pages\
│   │       ├── Dashboard.jsx     # Main dashboard: stocks grid, portfolio, watchlist, news, wallet
│   │       ├── Market.jsx        # Full market page: stock grid with search, buy/sell, charts
│   │       ├── Portfolio.jsx     # Portfolio holdings with region filtering
│   │       ├── Transactions.jsx  # Transaction history table
│   │       ├── Login.jsx         # Login form
│   │       └── Register.jsx      # Registration form
│   └── package.json
```

---

## 4. Key Architecture Decisions & Patterns

### Region Toggle (Global State via localStorage)
- The Navbar has a US/India toggle button.
- On click, it sets `localStorage.setItem('marketRegion', 'US' | 'India')` and fires `window.dispatchEvent(new Event('regionChange'))`.
- Every page listens for `regionChange` events and re-fetches data for the new region.
- **This is NOT React context** — it's a localStorage + custom DOM event pattern. Keep this in mind.

### Stock Data Flow
```
Frontend (axios GET) → Flask Route → stock_service.py → yfinance / Finnhub → JSON response
```
- **All stock prices** now go through `yfinance` (`ticker.fast_info`). Finnhub was removed for prices because it returned `0` for many tickers on the free tier.
- **Search** uses Yahoo Finance's `query2.finance.yahoo.com/v1/finance/search` endpoint directly (not yfinance library).
- **History** uses `yfinance` with `period="max"` for full historical OHLC data.
- **US News** uses Finnhub API. **Indian News** uses `yfinance` ticker.news for multiple Indian tickers.

### Chart Rendering (Hybrid)
- [ChartModal.jsx](file:///d:/stocksp/frontend/src/components/ChartModal.jsx) uses a **hybrid approach**:
  - **US stocks**: Renders a TradingView `widgetembed` iframe (full interactive chart with drawing tools, indicators, etc.)
  - **Indian stocks** (`.NS`, `.BO`): Uses `lightweight-charts` v5 with candlestick data from the backend `/stock/history/<symbol>` endpoint, because TradingView blocks NSE/BSE symbols in free widgets.
- Detection: `const isIndian = symbol.includes('.') || symbol.includes('.NS') || symbol.includes('.BO')`

### Price Field Naming Convention

> [!CAUTION]
> This is a source of bugs. The backend returns `{ c: price, dp: percentChange }` (Finnhub-style keys). Some frontend code references `stock.price` and `stock.change`, other code references `stock.c` and `stock.dp`. Both conventions exist simultaneously in Dashboard.jsx. The `fetchDefaultStocks` function maps to BOTH (`price`, `change`, `c`, `dp`) but searched stocks only have `c` and `dp`.

### Pagination
- Both Dashboard.jsx and Market.jsx have `currentPage` state, displaying 6 stocks per page with Previous/Next buttons.
- `stocks.slice((currentPage - 1) * 6, currentPage * 6)`

---

## 5. Database

- **MySQL** database named `stocksim`
- Connection: `mysql+pymysql://root:stock123ka@localhost/stocksim`
- JWT secret: `supersecretkey`
- Tables auto-created via `db.create_all()` on startup

### Models
| Model | Key Fields |
|---|---|
| User | id, username, email, password (hashed), wallet_balance, initial_balance |
| Holding | id, user_id, stock_symbol, quantity, average_price |
| Transaction | id, user_id, stock_symbol, transaction_type, quantity, price, created_at |
| Watchlist | id, user_id, symbol |

---

## 6. How to Run

### Backend
```powershell
cd d:\stocksp\backend
venv\Scripts\python app.py
# Runs on http://127.0.0.1:5000
```

### Frontend
```powershell
cd d:\stocksp\frontend
cmd /c npm run dev
# Runs on http://localhost:5174 (Vite)
```

> [!IMPORTANT]
> Use `cmd /c npm run dev` on this machine because PowerShell execution policy blocks npm scripts directly.

### Test Credentials
- Username: `ash`, Password: `1234`

---

## 7. API Endpoints Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/register` | No | Register new user |
| POST | `/login` | No | Login, returns JWT |
| GET | `/stock/<symbol>` | No | Get live price `{c, dp}` |
| GET | `/stock/search/<query>` | No | Search stocks by name/ticker |
| GET | `/stock/history/<symbol>` | No | OHLC candlestick history |
| GET | `/stock/news?region=US\|India` | No | Market news |
| GET | `/stock/portfolio` | JWT | User's holdings + wallet |
| GET | `/stock/transactions` | JWT | Transaction history |
| POST | `/trade/buy` | JWT | Buy stock `{stock_symbol, quantity, price}` |
| POST | `/trade/sell` | JWT | Sell stock `{stock_symbol, quantity, price}` |
| POST | `/watchlist/add` | JWT | Add symbol to watchlist |
| POST | `/watchlist/remove` | JWT | Remove from watchlist |
| GET | `/watchlist/list` | JWT | Get user's watchlist |

---

## 8. Known Bugs / Open Issues (ACTIVE)

### 🔴 Bug 1: US Stock Prices Not Showing After Search
- **Symptom**: When searching for a US stock (e.g., "AAPL"), the stock card appears but the price shows `$NaN` or `$0.00`.
- **Root Cause**: The `fetchDefaultStocks` function maps response to `{ price: response.data.c, c: response.data.c }`, but search results only set `{ ...response.data, c: response.data.c }`. The card template in Dashboard.jsx still references `stock.price?.toFixed(2)` in some places instead of `stock.c?.toFixed(2)`.
- **Fix needed**: Standardize all stock objects to use `c` and `dp` consistently OR always map both `price`/`c` and `change`/`dp`.

### 🔴 Bug 2: Dashboard.jsx Has JSX Syntax Error
- **Symptom**: Vite logs show `Expected corresponding closing tag for JSX fragment` at line ~435.
- **Root Cause**: During pagination refactoring, a `<>...</>` fragment was closed with `</div>` instead of `</>`.
- **Fix needed**: Review the JSX structure around the stock grid in Dashboard.jsx (around line 380-440) and fix unclosed/mismatched tags.

### 🟡 Bug 3: Stock Cards Too Large on Dashboard
- **Symptom**: User reported "the stock page is too big now."
- **Root Cause**: The stock grid in Dashboard was changed to `lg:col-span-2` and uses the same large card layout as Market.jsx. Dashboard should use a more compact card style since it shares space with Portfolio and Watchlist panels.

### 🟡 Bug 4: `openTradeModal` Parameter Order Inconsistency
- **History**: Originally `openTradeModal(type, stock)`, refactored to `openTradeModal(stock, type)` in some places but not all. Some call sites in Dashboard.jsx may still use the old order.

---

## 9. Restrictions & Gotchas

> [!WARNING]
> ### API Restrictions
> - **Finnhub free tier**: Rate-limited to 60 calls/min. Returns `0` for many non-US tickers. Currently only used for US news.
> - **TradingView iframe**: Free widget blocks NSE/BSE Indian stock symbols. That's why we use lightweight-charts for Indian stocks.
> - **Yahoo Finance `query2` search**: Undocumented API, uses `User-Agent` header spoofing. May break without notice.
> - **yfinance `fast_info`**: Can be slow (1-2s per call). When loading 10+ stocks concurrently this causes noticeable latency.

> [!WARNING]
> ### lightweight-charts v5 Breaking Change
> - Version 5.0 removed `chart.addCandlestickSeries()`.
> - New syntax: `chart.addSeries(CandlestickSeries, options)` where `CandlestickSeries` is imported from `lightweight-charts`.
> - This has already been fixed in ChartModal.jsx but watch out if you see the old syntax anywhere.

> [!IMPORTANT]
> ### Environment Specifics
> - OS: Windows
> - Shell: PowerShell (but npm commands need `cmd /c` prefix)
> - Python venv at `d:\stocksp\backend\venv\`
> - MySQL must be running locally with the `stocksim` database
> - Frontend Vite dev server runs on port 5174 (not default 5173)

---

## 10. What Was Done (Chronological Summary)

1. **Indian Market Support**: Added region toggle (US/India) to Navbar. Updated Dashboard, Market, Portfolio to filter by region. Added Indian stock defaults (RELIANCE.NS, TCS.NS, etc.).

2. **Indian Stock Prices**: Finnhub doesn't support `.NS`/`.BO` tickers on free tier. Switched to `yfinance` for Indian stock prices.

3. **Indian News**: Finnhub news is US-only. Built a custom news aggregator using `yfinance` ticker.news for 5 major Indian tickers with deduplication.

4. **Stock Card Overflow**: Long Indian ticker names overflowed cards. Added `truncate`, `min-w-0`, `flex-1` CSS and standardized font sizes.

5. **Search Engine Rebuild**: Migrated from Finnhub search to Yahoo Finance `query2` endpoint. Now returns company names alongside tickers.

6. **Chart Migration**: TradingView widgets block Indian stocks. Built hybrid system: TradingView iframe for US, `lightweight-charts` v5 native candlestick for India. Added `/stock/history/<symbol>` backend endpoint.

7. **Portfolio Region Filtering**: Portfolio and Watchlist now filter by region. Indian stocks show ₹, US stocks show $.

8. **Price Provider Unification**: Removed Finnhub for ALL prices. Now everything goes through `yfinance.Ticker.fast_info` for consistency.

9. **Search Result Expansion**: Removed the top-5 limit. All search results are now fetched and displayed with pagination (6 per page).

10. **Chart History**: Changed from `period="6mo"` → `period="2y"` → `period="max"` for full historical data.

---

## 11. What Needs To Be Done Next

### Immediate Fixes Required
1. **Fix Dashboard.jsx syntax error** — JSX fragment mismatch around line 435. The file currently fails to compile.
2. **Fix US stock price display** — Standardize price field to `stock.c` everywhere (Dashboard card template still uses `stock.price` in some spots).
3. **Compact Dashboard stock cards** — Dashboard shares space with Portfolio/Watchlist panels; stock cards need to be smaller/more compact than Market page cards.

### Pending Feature Work
4. **Watchlist data on Dashboard** — The watchlist section tries to look up stock prices from the `stocks` array, which may not contain the watchlisted symbols. Need independent price fetching for watchlist items.
5. **Search on Dashboard** — Verify the search flow works end-to-end after the syntax fix.

---

## 12. Key Files to Edit (Priority Order)

| Priority | File | What to Fix |
|---|---|---|
| 🔴 P0 | [Dashboard.jsx](file:///d:/stocksp/frontend/src/pages/Dashboard.jsx) | Fix JSX syntax error, standardize price fields, compact card layout |
| 🟡 P1 | [Market.jsx](file:///d:/stocksp/frontend/src/pages/Market.jsx) | Verify pagination & search work correctly after refactor |
| 🟡 P1 | [ChartModal.jsx](file:///d:/stocksp/frontend/src/components/ChartModal.jsx) | Working but verify both US iframe and Indian candlestick render |
| 🟢 P2 | [stock_service.py](file:///d:/stocksp/backend/services/stock_service.py) | Stable, no known issues |

---

## 13. Running Background Tasks

When you start working, you'll need to launch:
```powershell
# Terminal 1 — Backend
cd d:\stocksp\backend
venv\Scripts\python app.py

# Terminal 2 — Frontend
cd d:\stocksp\frontend
cmd /c npm run dev
```

The previous agent had both running as background tasks. They may or may not still be alive when you pick this up.
