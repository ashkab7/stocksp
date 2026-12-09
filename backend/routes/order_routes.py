import math
from datetime import datetime

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from database import db
from models.order import Order
from models.holding import Holding
from services.trading_service import process_pending_orders, live_price, order_triggered, create_bracket

order_bp = Blueprint('orders', __name__)

VALID_SIDES = ('BUY', 'SELL')
VALID_TYPES = ('LIMIT', 'STOP', 'STOP_LIMIT', 'TRAILING')


@order_bp.route('', methods=['GET'])
@jwt_required()
def list_orders():
    user_id = int(get_jwt_identity())
    # Fill anything that has triggered since the background check last ran.
    process_pending_orders(user_id)
    orders = Order.query.filter_by(user_id=user_id).order_by(Order.created_at.desc(), Order.id.desc()).limit(200).all()
    return jsonify([o.to_dict() for o in orders])


@order_bp.route('', methods=['POST'])
@jwt_required()
def create_order():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}

    symbol = str(data.get('stock_symbol') or '').strip().upper()
    side = str(data.get('side') or '').strip().upper()
    order_type = str(data.get('order_type') or '').strip().upper()

    if not symbol:
        return jsonify({"message": "Stock symbol is required"}), 400
    if side not in VALID_SIDES:
        return jsonify({"message": "Side must be BUY or SELL"}), 400
    if order_type not in VALID_TYPES:
        return jsonify({"message": "Order type must be LIMIT, STOP, STOP_LIMIT or TRAILING"}), 400
    if order_type == 'TRAILING' and side != 'SELL':
        return jsonify({"message": "Trailing stops are sell orders"}), 400

    try:
        quantity = int(data.get('quantity'))
    except (TypeError, ValueError):
        return jsonify({"message": "Quantity must be a whole number"}), 400
    if quantity < 1:
        return jsonify({"message": "Quantity must be at least 1"}), 400

    current = live_price(symbol)
    if current is None:
        return jsonify({"message": f"Could not get a live price for {symbol}"}), 400

    trail_pct = None
    if order_type == 'TRAILING':
        try:
            trail_pct = float(data.get('trail_pct'))
        except (TypeError, ValueError):
            return jsonify({"message": "Trail % must be a number"}), 400
        if not (0 < trail_pct < 50):
            return jsonify({"message": "Trail % must be between 0 and 50"}), 400
        target_price = current * (1 - trail_pct / 100)
    else:
        try:
            target_price = float(data.get('target_price'))
        except (TypeError, ValueError):
            return jsonify({"message": "Target price must be a number"}), 400
        if not math.isfinite(target_price) or target_price <= 0:
            return jsonify({"message": "Target price must be greater than 0"}), 400

    limit_price = None
    if order_type == 'STOP_LIMIT':
        try:
            limit_price = float(data.get('limit_price'))
        except (TypeError, ValueError):
            return jsonify({"message": "Stop-limit orders need a limit price"}), 400
        if not math.isfinite(limit_price) or limit_price <= 0:
            return jsonify({"message": "Limit price must be greater than 0"}), 400

    if side == 'SELL':
        holding = Holding.query.filter_by(user_id=user_id, stock_symbol=symbol).first()
        reserved = sum(o.quantity for o in Order.query.filter_by(
            user_id=user_id, stock_symbol=symbol, side='SELL', status='PENDING'))
        owned = holding.quantity if holding else 0
        if owned - reserved < quantity:
            return jsonify({"message": f"You only have {max(owned - reserved, 0)} unreserved shares of {symbol}"}), 400

    order = Order(
        user_id=user_id, stock_symbol=symbol, side=side, order_type=order_type,
        quantity=quantity, target_price=target_price, status='PENDING',
        trail_pct=trail_pct, peak_price=current if trail_pct else None,
        limit_price=limit_price, stop_triggered=False,
        created_at=datetime.utcnow(), updated_at=datetime.utcnow()
    )
    db.session.add(order)
    db.session.commit()

    note = None
    if order_triggered(order, current):
        # Price already satisfies the trigger: fill right away, like a real marketable order.
        process_pending_orders(user_id)
        note = "Trigger price was already reached, so the order was executed immediately."

    return jsonify({"message": "Order placed", "order": order.to_dict(),
                    "current_price": current, "note": note}), 201


@order_bp.route('/<int:order_id>/cancel', methods=['POST'])
@jwt_required()
def cancel_order(order_id):
    user_id = int(get_jwt_identity())
    order = Order.query.filter_by(id=order_id, user_id=user_id).first()
    if not order:
        return jsonify({"message": "Order not found"}), 404
    if order.status != 'PENDING':
        return jsonify({"message": f"Order is already {order.status.lower()}"}), 400
    order.status = 'CANCELLED'
    order.updated_at = datetime.utcnow()
    db.session.commit()
    return jsonify({"message": "Order cancelled", "order": order.to_dict()})


@order_bp.route('/bracket', methods=['POST'])
@jwt_required()
def attach_bracket():
    """Attach a stop-loss (or trailing stop) and/or take-profit to a position you hold.
    The two exits are One-Cancels-Other."""
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    symbol = str(data.get('stock_symbol') or '').strip()
    holding = Holding.query.filter_by(user_id=user_id, stock_symbol=symbol).first()
    if not holding:
        return jsonify({"message": "You don't hold this stock"}), 400

    def num(key):
        v = data.get(key)
        if v in (None, ''):
            return None
        v = float(v)
        if not math.isfinite(v) or v <= 0:
            raise ValueError(key)
        return v

    try:
        stop_loss, take_profit, trail_pct = num('stop_loss'), num('take_profit'), num('trail_pct')
        quantity = int(data.get('quantity') or holding.quantity)
    except (TypeError, ValueError):
        return jsonify({"message": "Prices must be positive numbers"}), 400
    if not (stop_loss or take_profit or trail_pct):
        return jsonify({"message": "Set a stop-loss, trailing stop or take-profit"}), 400
    if quantity < 1 or quantity > holding.quantity:
        return jsonify({"message": f"Quantity must be between 1 and {holding.quantity}"}), 400

    current = live_price(symbol)
    if current is None:
        return jsonify({"message": f"Could not get a live price for {symbol}"}), 400
    if stop_loss and stop_loss >= current:
        return jsonify({"message": f"Stop-loss must be below the current price ({current:.2f})"}), 400
    if take_profit and take_profit <= current:
        return jsonify({"message": f"Take-profit must be above the current price ({current:.2f})"}), 400
    if trail_pct and trail_pct >= 50:
        return jsonify({"message": "Trail % must be under 50"}), 400

    # Replace any existing exit orders on this position.
    for o in Order.query.filter_by(user_id=user_id, stock_symbol=symbol, side='SELL', status='PENDING').all():
        o.status = 'CANCELLED'
        o.note = 'Replaced by new stop-loss / take-profit'
        o.updated_at = datetime.utcnow()

    legs = create_bracket(user_id, symbol, quantity, stop_loss, take_profit, trail_pct)
    db.session.commit()
    return jsonify({"message": "Exit orders set", "orders": [o.to_dict() for o in legs]}), 201
