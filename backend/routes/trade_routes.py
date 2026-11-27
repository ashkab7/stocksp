from flask import Blueprint, request, jsonify

from flask_jwt_extended import (
    jwt_required,
    get_jwt_identity
)

from models.user import User
from models.holding import Holding
from models.transaction import Transaction

from database import db

from services.stock_service import get_stock_price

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


def _live_price(symbol):
    """Return a usable live price, or None if the symbol has no valid quote."""
    price = (get_stock_price(symbol) or {}).get('c')
    try:
        price = float(price)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(price) or price <= 0:
        return None
    return price

# =========================================
# BUY STOCK
# =========================================

@trade_bp.route('/buy', methods=['POST'])
@jwt_required()
def buy_stock():

    user_id = int(get_jwt_identity())

    symbol, quantity, error = _parse_trade_request()
    if error:
        return error

    current_price = _live_price(symbol)

    if current_price is None:
        return jsonify({
            "message": f"Could not get a live price for {symbol}"
        }), 400

    total_cost = current_price * quantity

    user = User.query.get(user_id)

    if user.wallet_balance < total_cost:

        return jsonify({
            "message": "Insufficient balance"
        }), 400

    holding = Holding.query.filter_by(
        user_id=user_id,
        stock_symbol=symbol
    ).first()

    if holding:

        total_shares = holding.quantity + quantity

        new_average = (
            (
                holding.average_price *
                holding.quantity
            )
            +
            total_cost
        ) / total_shares

        holding.quantity = total_shares
        holding.average_price = new_average

    else:

        holding = Holding(
            user_id=user_id,
            stock_symbol=symbol,
            quantity=quantity,
            average_price=current_price
        )

        db.session.add(holding)

    user.wallet_balance -= total_cost

    transaction = Transaction(
        user_id=user_id,
        stock_symbol=symbol,
        transaction_type='BUY',
        quantity=quantity,
        price=current_price
    )

    db.session.add(transaction)

    db.session.commit()

    return jsonify({
        "message": "Stock purchased successfully",
        "remaining_balance": user.wallet_balance
    })


# =========================================
# SELL STOCK
# =========================================

@trade_bp.route('/sell', methods=['POST'])
@jwt_required()
def sell_stock():

    user_id = int(get_jwt_identity())

    symbol, quantity, error = _parse_trade_request()
    if error:
        return error

    holding = Holding.query.filter_by(
        user_id=user_id,
        stock_symbol=symbol
    ).first()

    if not holding:

        return jsonify({
            "message": "Stock not owned"
        }), 400

    if holding.quantity < quantity:

        return jsonify({
            "message": "Not enough shares"
        }), 400

    current_price = _live_price(symbol)

    if current_price is None:
        return jsonify({
            "message": f"Could not get a live price for {symbol}"
        }), 400

    total_value = current_price * quantity

    user = User.query.get(user_id)

    user.wallet_balance += total_value

    holding.quantity -= quantity

    if holding.quantity == 0:

        db.session.delete(holding)

    transaction = Transaction(
        user_id=user_id,
        stock_symbol=symbol,
        transaction_type='SELL',
        quantity=quantity,
        price=current_price
    )

    db.session.add(transaction)

    db.session.commit()

    return jsonify({
        "message": "Stock sold successfully",
        "updated_balance": user.wallet_balance
    })