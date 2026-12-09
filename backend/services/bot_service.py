"""The AI trading bot.

It is a rule-based quant strategy, not a language model: every cycle it scores a
universe of liquid stocks using technical indicators (moving averages, 20-day
momentum, RSI and volatility), sells positions that hit risk limits or lose their
signal, and buys the best-scoring names with equal position sizing. Every trade is
stored with a plain-English reason so users can learn from what it does.
"""
import math
import time
import threading
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor

from database import db
from models.bot import BotAccount, BotHolding, BotTrade
from models.user import User
from models.snapshot import EquitySnapshot
from services.stock_service import get_stock_history
from services.trading_service import live_prices, user_equity, record_snapshot, return_pct

UNIVERSE = {
    'US': ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'META', 'TSLA', 'JPM', 'V', 'UNH',
           'XOM', 'JNJ', 'WMT', 'MA', 'PG', 'HD', 'LLY', 'KO', 'COST', 'AVGO',
           'AMD', 'NFLX', 'CRM', 'ORCL', 'DIS'],
    'India': ['RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HDFCBANK.NS', 'ICICIBANK.NS', 'SBIN.NS',
              'BHARTIARTL.NS', 'ITC.NS', 'LT.NS', 'HINDUNILVR.NS', 'KOTAKBANK.NS', 'AXISBANK.NS',
              'ASIANPAINT.NS', 'MARUTI.NS', 'TITAN.NS', 'BAJFINANCE.NS', 'SUNPHARMA.NS',
              'WIPRO.NS', 'HCLTECH.NS', 'ULTRACEMCO.NS', 'NTPC.NS', 'POWERGRID.NS'],
}

STRATEGIES = {
    'momentum': {
        'label': 'Momentum Rider',
        'description': 'Buys stocks in strong uptrends (price above its 50-day average, 20-day average above 50-day) and sells when the trend breaks.',
    },
    'mean_reversion': {
        'label': 'Dip Buyer',
        'description': 'Buys quality stocks after sharp sell-offs (RSI below 35) and sells once they bounce back (RSI above 65).',
    },
    'balanced': {
        'label': 'Balanced AI',
        'description': 'Blends trend, momentum, RSI and volatility into a single score, buys the top-scoring stocks and trims the weakest.',
    },
}

MAX_POSITIONS = 6
CASH_BUFFER = 0.03          # keep 3% cash
STOP_LOSS_PCT = -8.0        # sell if a position is down 8%
TAKE_PROFIT_PCT = 25.0      # sell if a position is up 25%
AUTO_RUN_MINUTES = 30

_HIST_CACHE = {}
_HIST_TTL = 30 * 60
_HIST_LOCK = threading.Lock()
_RUN_LOCK = threading.Lock()


# =========================================
# INDICATORS
# =========================================

def _closes(symbol):
    now = time.time()
    with _HIST_LOCK:
        hit = _HIST_CACHE.get(symbol)
    if hit and now - hit[0] < _HIST_TTL:
        return hit[1]
    bars = get_stock_history(symbol, period='6mo', interval='1d')
    closes = [b['close'] for b in bars if b.get('close')]
    if closes:
        with _HIST_LOCK:
            _HIST_CACHE[symbol] = (now, closes)
    return closes


def _sma(values, n):
    return sum(values[-n:]) / n if len(values) >= n else None


def _rsi(values, n=14):
    if len(values) <= n:
        return None
    gains, losses = 0.0, 0.0
    for i in range(-n, 0):
        diff = values[i] - values[i - 1]
        if diff >= 0:
            gains += diff
        else:
            losses -= diff
    if losses == 0:
        return 100.0
    rs = (gains / n) / (losses / n)
    return 100 - 100 / (1 + rs)


def _volatility(values, n=20):
    if len(values) <= n:
        return None
    rets = [values[i] / values[i - 1] - 1 for i in range(-n, 0)]
    mean = sum(rets) / n
    var = sum((r - mean) ** 2 for r in rets) / n
    return math.sqrt(var) * math.sqrt(252) * 100


def analyze(symbol, price=None):
    closes = list(_closes(symbol))
    if len(closes) < 55:
        return None
    if price:
        closes[-1] = price  # use the live quote as today's close
    p = closes[-1]
    return {
        'symbol': symbol,
        'price': p,
        'sma20': _sma(closes, 20),
        'sma50': _sma(closes, 50),
        'ret20': (p / closes[-21] - 1) * 100,
        'rsi': _rsi(closes),
        'vol': _volatility(closes),
    }


def score(strategy, a):
    """Return (score, buy_signal, sell_signal, reason)."""
    trend_up = a['price'] > a['sma50'] and a['sma20'] > a['sma50']
    desc = (f"price {a['price']:.2f}, 20d avg {a['sma20']:.2f}, 50d avg {a['sma50']:.2f}, "
            f"20-day return {a['ret20']:+.1f}%, RSI {a['rsi']:.0f}")

    if strategy == 'momentum':
        s = a['ret20'] + (5 if trend_up else -5)
        buy = trend_up and a['ret20'] > 2
        sell = a['price'] < a['sma50'] or a['ret20'] < -3
        why = 'uptrend with positive momentum' if buy else ('trend broke' if sell else 'no clear signal')
    elif strategy == 'mean_reversion':
        s = 50 - a['rsi']
        buy = a['rsi'] < 35
        sell = a['rsi'] > 65
        why = 'oversold (RSI under 35), expecting a bounce' if buy else (
            'overbought (RSI over 65), taking the rebound' if sell else 'RSI in neutral zone')
    else:
        s = max(-15, min(15, a['ret20'])) * 0.6
        s += 5 if a['price'] > a['sma50'] else -5
        s += 3 if a['sma20'] > a['sma50'] else -3
        if a['rsi'] < 30:
            s += 4
        elif a['rsi'] > 75:
            s -= 6
        if a['vol'] and a['vol'] > 55:
            s -= 3
        buy = s > 7 and a['rsi'] < 75  # don't chase overbought names
        sell = s < -3
        why = f'composite score {s:.1f} ' + ('(strong)' if buy else '(weak)' if sell else '(neutral)')
    return s, buy, sell, f"{why}: {desc}"


# =========================================
# BOT ACCOUNT HELPERS
# =========================================

def bot_equity(bot, prices=None):
    holdings = BotHolding.query.filter_by(bot_id=bot.id).all()
    if prices is None:
        prices = live_prices([h.stock_symbol for h in holdings])
    value = sum(h.quantity * (prices.get(h.stock_symbol) or h.average_price) for h in holdings)
    return bot.cash + value


def create_or_reset_bot(user, strategy='balanced', region='US', name=None):
    """(Re)start the bot with the same account value the user has right now."""
    strategy = strategy if strategy in STRATEGIES else 'balanced'
    region = region if region in UNIVERSE else 'US'
    start = round(user_equity(user), 2)

    bot = BotAccount.query.filter_by(user_id=user.id).first()
    if bot:
        BotHolding.query.filter_by(bot_id=bot.id).delete()
        BotTrade.query.filter_by(bot_id=bot.id).delete()
        EquitySnapshot.query.filter_by(owner_type='bot', owner_id=bot.id).delete()
    else:
        bot = BotAccount(user_id=user.id)
        db.session.add(bot)

    bot.name = (name or bot.name or 'StockBot')[:60]
    bot.strategy = strategy
    bot.region = region
    bot.cash = start
    bot.initial_balance = start
    bot.user_start_equity = start
    bot.created_at = datetime.utcnow()
    bot.last_run_at = None
    db.session.commit()
    return bot


def run_bot_cycle(bot):
    """One trading cycle. Returns the list of BotTrade rows created."""
    with _RUN_LOCK:
        universe = UNIVERSE.get(bot.region, UNIVERSE['US'])
        holdings = {h.stock_symbol: h for h in BotHolding.query.filter_by(bot_id=bot.id).all()}
        symbols = set(universe) | set(holdings)
        prices = live_prices(symbols)

        with ThreadPoolExecutor(max_workers=8) as pool:
            analyses = {a['symbol']: a for a in pool.map(
                lambda s: analyze(s, prices.get(s)), symbols) if a}

        trades = []

        # ---- 1. exits: risk rules first, then signal ----
        for sym, h in list(holdings.items()):
            price = prices.get(sym) or (analyses.get(sym) or {}).get('price')
            if not price:
                continue
            pnl_pct = (price / h.average_price - 1) * 100
            reason = None
            if pnl_pct <= STOP_LOSS_PCT:
                reason = f"Stop-loss: position down {pnl_pct:.1f}% (limit {STOP_LOSS_PCT:.0f}%). Cutting the loss."
            elif pnl_pct >= TAKE_PROFIT_PCT:
                reason = f"Take-profit: position up {pnl_pct:.1f}%. Locking in gains."
            elif sym in analyses:
                _, _, sell, why = score(bot.strategy, analyses[sym])
                if sell:
                    reason = f"Sell signal, {why}"
            if reason:
                proceeds = h.quantity * price
                bot.cash += proceeds
                trades.append(BotTrade(bot_id=bot.id, stock_symbol=sym, side='SELL',
                                       quantity=h.quantity, price=price, reason=reason[:500],
                                       realized_pnl=(price - h.average_price) * h.quantity))
                db.session.delete(h)
                del holdings[sym]

        # ---- 2. entries: best scores, equal weight ----
        equity = bot.cash + sum(h.quantity * (prices.get(s) or h.average_price) for s, h in holdings.items())
        slots = MAX_POSITIONS - len(holdings)
        if slots > 0:
            candidates = []
            for sym, a in analyses.items():
                if sym in holdings or sym not in universe:
                    continue
                s, buy, _, why = score(bot.strategy, a)
                if buy:
                    candidates.append((s, sym, why))
            candidates.sort(reverse=True)
            target = equity / MAX_POSITIONS
            for s, sym, why in candidates[:slots]:
                price = prices.get(sym) or analyses[sym]['price']
                budget = min(target, bot.cash - equity * CASH_BUFFER)
                qty = int(budget // price) if price > 0 else 0
                if qty < 1:
                    continue
                bot.cash -= qty * price
                db.session.add(BotHolding(bot_id=bot.id, stock_symbol=sym, quantity=qty, average_price=price))
                trades.append(BotTrade(bot_id=bot.id, stock_symbol=sym, side='BUY', quantity=qty,
                                       price=price, reason=f"Buy signal, {why}"[:500]))

        for t in trades:
            db.session.add(t)
        bot.last_run_at = datetime.utcnow()
        db.session.flush()

        # ---- 3. snapshots for the race chart ----
        b_eq = bot_equity(bot)
        record_snapshot('bot', bot.id, b_eq, bot.initial_balance, min_gap_minutes=0)
        user = User.query.get(bot.user_id)
        if user:
            record_snapshot('user', user.id, user_equity(user), user.initial_balance, min_gap_minutes=0)
        db.session.commit()
        return trades


def run_due_bots():
    """Called by the background worker: run every bot whose last run is old enough."""
    now = datetime.utcnow()
    for bot in BotAccount.query.all():
        if bot.last_run_at and (now - bot.last_run_at).total_seconds() < AUTO_RUN_MINUTES * 60:
            continue
        try:
            run_bot_cycle(bot)
        except Exception as e:  # keep the worker alive
            db.session.rollback()
            print(f"Bot {bot.id} cycle failed: {e}")


def user_realized_stats(transactions):
    """Replay a user's trades with average-cost accounting to get realized P/L and win rate."""
    pos = {}
    realized, wins, closes = 0.0, 0, 0
    for tx in sorted(transactions, key=lambda t: t.created_at or datetime.min):
        qty, avg = pos.get(tx.stock_symbol, (0, 0.0))
        if tx.transaction_type == 'BUY':
            new_qty = qty + tx.quantity
            avg = (avg * qty + tx.price * tx.quantity) / new_qty if new_qty else 0
            pos[tx.stock_symbol] = (new_qty, avg)
        else:
            pnl = (tx.price - avg) * tx.quantity
            realized += pnl
            closes += 1
            wins += 1 if pnl > 0 else 0
            pos[tx.stock_symbol] = (max(qty - tx.quantity, 0), avg)
    return {
        'realized_pnl': realized,
        'closed_trades': closes,
        'win_rate': (wins / closes * 100) if closes else None,
    }
