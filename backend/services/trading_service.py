"""Shared trading logic: executing trades, valuing accounts, pending orders, snapshots."""
import math
from datetime import datetime, timedelta
from concurrent.futures import ThreadPoolExecutor

from database import db
from models.user import User
from models.holding import Holding
from models.transaction import Transaction
from models.order import Order
from models.snapshot import EquitySnapshot
from services.stock_service import get_stock_price


class TradeError(Exception):
    pass


def live_price(symbol):
    """Return a usable live price, or None if the symbol has no valid quote."""
    price = (get_stock_price(symbol) or {}).get('c')
    try:
        price = float(price)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(price) or price <= 0:
        return None
    return price


def live_prices(symbols):
    """Fetch several prices in parallel. Returns {symbol: price or None}."""
    symbols = list({s for s in symbols if s})
    if not symbols:
        return {}
    with ThreadPoolExecutor(max_workers=8) as pool:
        return dict(zip(symbols, pool.map(live_price, symbols)))


# =========================================
# EXECUTION (no commit; caller commits)
# =========================================

def execute_buy(user, symbol, quantity, price, order_type='MARKET'):
    total_cost = price * quantity
    if user.wallet_balance < total_cost:
        raise TradeError("Insufficient balance")

    holding = Holding.query.filter_by(user_id=user.id, stock_symbol=symbol).first()
    if holding:
        total_shares = holding.quantity + quantity
        holding.average_price = (holding.average_price * holding.quantity + total_cost) / total_shares
        holding.quantity = total_shares
    else:
        db.session.add(Holding(
            user_id=user.id, stock_symbol=symbol, quantity=quantity, average_price=price
        ))

    user.wallet_balance -= total_cost
    db.session.add(Transaction(
        user_id=user.id, stock_symbol=symbol, transaction_type='BUY',
        quantity=quantity, price=price, order_type=order_type
    ))
    return total_cost


def execute_sell(user, symbol, quantity, price, order_type='MARKET'):
    holding = Holding.query.filter_by(user_id=user.id, stock_symbol=symbol).first()
    if not holding:
        raise TradeError("Stock not owned")
    if holding.quantity < quantity:
        raise TradeError("Not enough shares")

    total_value = price * quantity
    user.wallet_balance += total_value
    holding.quantity -= quantity
    if holding.quantity == 0:
        db.session.delete(holding)

    db.session.add(Transaction(
        user_id=user.id, stock_symbol=symbol, transaction_type='SELL',
        quantity=quantity, price=price, order_type=order_type
    ))
    return total_value


# =========================================
# VALUATION
# =========================================

def user_equity(user, prices=None):
    """Cash + market value of holdings. Falls back to average cost if no live quote."""
    holdings = Holding.query.filter_by(user_id=user.id).all()
    if prices is None:
        prices = live_prices([h.stock_symbol for h in holdings])
    value = sum(h.quantity * (prices.get(h.stock_symbol) or h.average_price) for h in holdings)
    return user.wallet_balance + value


def return_pct(equity, initial):
    return ((equity - initial) / initial * 100) if initial else 0.0


def record_snapshot(owner_type, owner_id, equity, initial, min_gap_minutes=10):
    """Store an equity point, at most one per min_gap_minutes per owner."""
    last = EquitySnapshot.query.filter_by(owner_type=owner_type, owner_id=owner_id) \
        .order_by(EquitySnapshot.created_at.desc()).first()
    now = datetime.utcnow()
    if last and min_gap_minutes and now - last.created_at < timedelta(minutes=min_gap_minutes):
        return last
    snap = EquitySnapshot(
        owner_type=owner_type, owner_id=owner_id, equity=equity,
        return_pct=return_pct(equity, initial), created_at=now
    )
    db.session.add(snap)
    return snap


# =========================================
# PENDING ORDERS
# =========================================

def update_trailing(order, price):
    """Move a trailing stop up as the price makes new highs."""
    if order.order_type != 'TRAILING' or not order.trail_pct:
        return
    if not order.peak_price or price > order.peak_price:
        order.peak_price = price
        order.target_price = price * (1 - order.trail_pct / 100)


def order_triggered(order, price):
    if order.order_type == 'LIMIT':
        return price <= order.target_price if order.side == 'BUY' else price >= order.target_price
    if order.order_type == 'TRAILING':
        return price <= order.target_price
    if order.order_type == 'STOP_LIMIT':
        if not order.stop_triggered:
            hit = price >= order.target_price if order.side == 'BUY' else price <= order.target_price
            if not hit:
                return False
            order.stop_triggered = True
            order.note = f'Stop hit at {price:.2f}; now a limit order at {order.limit_price:.2f}'
            order.updated_at = datetime.utcnow()
        return price <= order.limit_price if order.side == 'BUY' else price >= order.limit_price
    # STOP
    return price >= order.target_price if order.side == 'BUY' else price <= order.target_price


def process_pending_orders(user_id=None):
    """Check pending orders against live prices and fill the ones whose trigger is hit.
    Returns the list of orders that changed status."""
    query = Order.query.filter_by(status='PENDING')
    if user_id is not None:
        query = query.filter_by(user_id=user_id)
    pending = query.order_by(Order.created_at).all()
    if not pending:
        return []

    prices = live_prices([o.stock_symbol for o in pending])
    changed = []
    for order in pending:
        if order.status != 'PENDING':  # cancelled by an OCO sibling earlier in this loop
            continue
        price = prices.get(order.stock_symbol)
        if price is None:
            continue
        update_trailing(order, price)
        if not order_triggered(order, price):
            continue
        user = User.query.get(order.user_id)
        order.updated_at = datetime.utcnow()
        if not user:
            order.status = 'REJECTED'
            order.note = 'User not found'
            changed.append(order)
            continue
        try:
            if order.side == 'BUY':
                execute_buy(user, order.stock_symbol, order.quantity, price, order.order_type)
            else:
                execute_sell(user, order.stock_symbol, order.quantity, price, order.order_type)
            order.status = 'FILLED'
            order.filled_price = price
            order.note = f'Triggered at {price:.2f}'
            if order.oco_group:
                for sibling in Order.query.filter(
                        Order.oco_group == order.oco_group, Order.id != order.id,
                        Order.status == 'PENDING').all():
                    sibling.status = 'CANCELLED'
                    sibling.note = 'Cancelled: other side of the bracket filled'
                    sibling.updated_at = datetime.utcnow()
                    changed.append(sibling)
        except TradeError as e:
            order.status = 'REJECTED'
            order.note = str(e)
        changed.append(order)

    _cancel_orphaned_sells(user_id)
    db.session.commit()
    return changed


def _cancel_orphaned_sells(user_id=None):
    """Cancel pending SELL orders for stocks the user no longer owns (e.g. sold manually)."""
    query = Order.query.filter_by(status='PENDING', side='SELL')
    if user_id is not None:
        query = query.filter_by(user_id=user_id)
    for order in query.all():
        if not Holding.query.filter_by(user_id=order.user_id, stock_symbol=order.stock_symbol).first():
            order.status = 'CANCELLED'
            order.note = 'Cancelled: position was closed'
            order.updated_at = datetime.utcnow()


def create_bracket(user_id, symbol, quantity, stop_loss=None, take_profit=None, trail_pct=None):
    """Attach exit orders to a position. When there are two, they are One-Cancels-Other."""
    import uuid
    now = datetime.utcnow()
    legs = []
    if trail_pct:
        price = live_price(symbol) or 0
        legs.append(Order(user_id=user_id, stock_symbol=symbol, side='SELL', order_type='TRAILING',
                          quantity=quantity, trail_pct=trail_pct, peak_price=price,
                          target_price=price * (1 - trail_pct / 100), created_at=now, updated_at=now))
    elif stop_loss:
        legs.append(Order(user_id=user_id, stock_symbol=symbol, side='SELL', order_type='STOP',
                          quantity=quantity, target_price=stop_loss, created_at=now, updated_at=now))
    if take_profit:
        legs.append(Order(user_id=user_id, stock_symbol=symbol, side='SELL', order_type='LIMIT',
                          quantity=quantity, target_price=take_profit, created_at=now, updated_at=now))
    group = uuid.uuid4().hex[:16] if len(legs) > 1 else None
    for leg in legs:
        leg.status = 'PENDING'
        leg.oco_group = group
        db.session.add(leg)
    return legs


# =========================================
# PRICE ALERTS
# =========================================

def check_price_alerts(user_id=None):
    from models.alert import PriceAlert
    query = PriceAlert.query.filter_by(triggered=False)
    if user_id is not None:
        query = query.filter_by(user_id=user_id)
    alerts = query.all()
    if not alerts:
        return []
    prices = live_prices([a.stock_symbol for a in alerts])
    fired = []
    for a in alerts:
        price = prices.get(a.stock_symbol)
        if price is None:
            continue
        if (a.condition == 'ABOVE' and price >= a.target_price) or \
           (a.condition == 'BELOW' and price <= a.target_price):
            a.triggered = True
            a.triggered_price = price
            a.triggered_at = datetime.utcnow()
            fired.append(a)
    db.session.commit()
    return fired
