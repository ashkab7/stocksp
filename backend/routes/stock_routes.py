from flask import Blueprint, jsonify, request

from flask_jwt_extended import (
    jwt_required,
    get_jwt_identity
)

from models.holding import Holding
from models.user import User
from models.transaction import Transaction
from models.snapshot import EquitySnapshot
from database import db
from services.trading_service import record_snapshot

from services.stock_service import (
    get_stock_price,
    get_stock_prices_batch,
    search_stocks,
    get_market_news,
    get_stock_history,
    get_indices,
)

stock_bp = Blueprint('stock', __name__)


# =========================================
# BATCH PRICES (must be before /<symbol>)
# =========================================

@stock_bp.route('/batch', methods=['POST'])
def batch_prices():
    symbols = request.json.get('symbols', []) if request.is_json else []
    return jsonify(get_stock_prices_batch(symbols))


# =========================================
# MARKET INDICES (must be before /<symbol>)
# =========================================

@stock_bp.route('/indices')
def indices():
    return jsonify(get_indices())


# =========================================
# LIVE STOCK PRICE API
# =========================================

@stock_bp.route('/<symbol>')
def stock_price(symbol):

    data = get_stock_price(symbol)

    return jsonify(data)


# =========================================
# SEARCH STOCKS
# =========================================

@stock_bp.route('/search/<query>')
def search(query):
    data = search_stocks(query)
    return jsonify(data)


# =========================================
# HISTORICAL DATA
# =========================================

@stock_bp.route('/history/<symbol>')
def history(symbol):
    from flask import request
    period = request.args.get('period', '2y')
    interval = request.args.get('interval', '1d')
    data = get_stock_history(symbol, period=period, interval=interval)
    return jsonify(data)

# =========================================
# MARKET NEWS
# =========================================

@stock_bp.route('/news')
def market_news():
    from flask import request
    region = request.args.get('region', 'US')
    data = get_market_news(region)
    return jsonify(data)


# =========================================
# PORTFOLIO
# =========================================

@stock_bp.route('/portfolio')
@jwt_required()
def portfolio():

    user_id = int(get_jwt_identity())

    user = User.query.get(user_id)

    holdings = Holding.query.filter_by(
        user_id=user_id
    ).all()

    portfolio_data = []

    for holding in holdings:

        stock_data = get_stock_price(holding.stock_symbol)
        live = stock_data.get('c') if stock_data else None
        current_price = live if live and live > 0 else holding.average_price

        portfolio_data.append({

            "symbol": holding.stock_symbol,

            "quantity": holding.quantity,

            "average_price": holding.average_price,

            "current_price": current_price,

            "day_change_pct": (stock_data or {}).get('dp') or 0

        })

    # Store a point for the performance chart (at most one every 15 minutes).
    try:
        equity = user.wallet_balance + sum(
            h["quantity"] * h["current_price"] for h in portfolio_data
        )
        record_snapshot('user', user_id, equity, user.initial_balance, min_gap_minutes=15)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print("Snapshot error:", e)

    return jsonify({

        "wallet_balance": user.wallet_balance,

        "initial_balance": user.initial_balance,

        "holdings": portfolio_data

    })


# =========================================
# TRANSACTION HISTORY
# =========================================

@stock_bp.route('/transactions')
@jwt_required()
def transactions():

    user_id = int(get_jwt_identity())

    transactions = Transaction.query.filter_by(
        user_id=user_id
    ).order_by(
        Transaction.created_at.desc()
    ).all()

    # Replay oldest-first with average-cost accounting to get realized P/L per sell.
    positions = {}
    realized = {}
    for tx in sorted(transactions, key=lambda t: (t.created_at, t.id)):
        qty, avg = positions.get(tx.stock_symbol, (0, 0.0))
        if tx.transaction_type == 'BUY':
            new_qty = qty + tx.quantity
            avg = (avg * qty + tx.price * tx.quantity) / new_qty if new_qty else 0
            positions[tx.stock_symbol] = (new_qty, avg)
        else:
            realized[tx.id] = (tx.price - avg) * tx.quantity
            positions[tx.stock_symbol] = (max(qty - tx.quantity, 0), avg)

    transaction_data = []

    for tx in transactions:

        transaction_data.append({

            "id": tx.id,

            "symbol": tx.stock_symbol,

            "type": tx.transaction_type,

            "order_type": tx.order_type or 'MARKET',

            "quantity": tx.quantity,

            "price": tx.price,

            "total": tx.price * tx.quantity,

            "realized_pnl": realized.get(tx.id),

            "created_at": tx.created_at.strftime(
                "%Y-%m-%d %H:%M:%S"
            )

        })

    return jsonify(transaction_data)


# =========================================
# PERFORMANCE HISTORY (account value over time)
# =========================================

@stock_bp.route('/performance')
@jwt_required()
def performance():

    user_id = int(get_jwt_identity())

    snaps = EquitySnapshot.query.filter_by(
        owner_type='user', owner_id=user_id
    ).order_by(EquitySnapshot.created_at).all()

    return jsonify([{
        "time": s.created_at.strftime("%Y-%m-%d %H:%M"),
        "equity": round(s.equity, 2),
        "return_pct": round(s.return_pct, 3),
    } for s in snaps])
