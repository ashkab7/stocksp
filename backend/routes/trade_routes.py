from flask import Blueprint, request, jsonify

from flask_jwt_extended import (
    jwt_required,
    get_jwt_identity
)

from models.user import User

from database import db

from services.trading_service import (
    live_price,
    execute_buy,
    execute_sell,
    TradeError,
    create_bracket,
)
from models.holding import Holding
import math

trade_bp = Blueprint('trade', __name__)


def _parse_trade_request():
    """Return (symbol, quantity, error_response). quantity must be a whole number >= 1."""
    data = request.get_json(silent=True) or {}

    symbol = str(data.get('stock_symbol') or '').strip()
    if not symbol:
        return None, None, (jsonify({"message": "Stock symbol is required"}), 400)

    raw_qty = data.get('quantity')
    try:
        quantity = int(raw_qty)
    except (TypeError, ValueError):
        return None, None, (jsonify({"message": "Quantity must be a whole number"}), 400)

    if isinstance(raw_qty, float) and raw_qty != quantity:
        return None, None, (jsonify({"message": "Quantity must be a whole number"}), 400)

    if quantity < 1:
        return None, None, (jsonify({"message": "Quantity must be at least 1"}), 400)

    return symbol, quantity, None


# =========================================
# BUY STOCK (market order)
# =========================================

@trade_bp.route('/buy', methods=['POST'])
@jwt_required()
def buy_stock():

    user_id = int(get_jwt_identity())

    symbol, quantity, error = _parse_trade_request()
    if error:
        return error

    current_price = live_price(symbol)
    if current_price is None:
        return jsonify({"message": f"Could not get a live price for {symbol}"}), 400

    user = User.query.get(user_id)

    # Optional exits attached to the buy (bracket order).
    data = request.get_json(silent=True) or {}
    exits = {}
    for key in ('stop_loss', 'take_profit', 'trail_pct'):
        raw = data.get(key)
        if raw in (None, ''):
            continue
        try:
            val = float(raw)
        except (TypeError, ValueError):
            return jsonify({"message": f"{key.replace('_', ' ')} must be a number"}), 400
        if not math.isfinite(val) or val <= 0:
            return jsonify({"message": f"{key.replace('_', ' ')} must be greater than 0"}), 400
        exits[key] = val
    if exits.get('stop_loss') and exits['stop_loss'] >= current_price:
        return jsonify({"message": f"Stop-loss must be below the buy price ({current_price:.2f})"}), 400
    if exits.get('take_profit') and exits['take_profit'] <= current_price:
        return jsonify({"message": f"Take-profit must be above the buy price ({current_price:.2f})"}), 400

    try:
        execute_buy(user, symbol, quantity, current_price, 'BRACKET' if exits else 'MARKET')
    except TradeError as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 400

    if exits:
        db.session.flush()
        create_bracket(user_id, symbol, quantity, exits.get('stop_loss'),
                       exits.get('take_profit'), exits.get('trail_pct'))

    db.session.commit()

    return jsonify({
        "message": "Stock purchased successfully" + (" with exit orders" if exits else ""),
        "price": current_price,
        "remaining_balance": user.wallet_balance
    })


# =========================================
# SELL STOCK (market order)
# =========================================

@trade_bp.route('/sell', methods=['POST'])
@jwt_required()
def sell_stock():

    user_id = int(get_jwt_identity())

    symbol, quantity, error = _parse_trade_request()
    if error:
        return error

    user = User.query.get(user_id)

    # Check ownership before fetching a price so the error is immediate.
    holding = Holding.query.filter_by(user_id=user_id, stock_symbol=symbol).first()
    if not holding:
        return jsonify({"message": "Stock not owned"}), 400
    if holding.quantity < quantity:
        return jsonify({"message": "Not enough shares"}), 400

    current_price = live_price(symbol)
    if current_price is None:
        return jsonify({"message": f"Could not get a live price for {symbol}"}), 400

    try:
        execute_sell(user, symbol, quantity, current_price)
    except TradeError as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 400

    db.session.commit()

    return jsonify({
        "message": "Stock sold successfully",
        "price": current_price,
        "updated_balance": user.wallet_balance
    })



# =========================================
# CLOSE POSITION (sell all shares)
# =========================================

@trade_bp.route('/close', methods=['POST'])
@jwt_required()
def close_position():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    symbol = str(data.get('stock_symbol') or '').strip()
    holding = Holding.query.filter_by(user_id=user_id, stock_symbol=symbol).first()
    if not holding:
        return jsonify({"message": "Stock not owned"}), 400
    price = live_price(symbol)
    if price is None:
        return jsonify({"message": f"Could not get a live price for {symbol}"}), 400
    user = User.query.get(user_id)
    qty = holding.quantity
    pnl = (price - holding.average_price) * qty
    execute_sell(user, symbol, qty, price)
    db.session.commit()
    return jsonify({"message": f"Closed {qty} {symbol} at {price:.2f}", "realized_pnl": pnl,
                    "updated_balance": user.wallet_balance})
