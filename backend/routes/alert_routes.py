import math

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from database import db
from models.alert import PriceAlert
from services.trading_service import check_price_alerts, live_price

alert_bp = Blueprint('alerts', __name__)


@alert_bp.route('', methods=['GET'])
@jwt_required()
def list_alerts():
    user_id = int(get_jwt_identity())
    check_price_alerts(user_id)
    rows = PriceAlert.query.filter_by(user_id=user_id).order_by(PriceAlert.created_at.desc()).all()
    return jsonify([a.to_dict() for a in rows])


@alert_bp.route('/unseen', methods=['GET'])
@jwt_required()
def unseen():
    """Triggered alerts not shown yet; marks them seen. Polled by the navbar."""
    user_id = int(get_jwt_identity())
    rows = PriceAlert.query.filter_by(user_id=user_id, triggered=True, seen=False).all()
    for a in rows:
        a.seen = True
    db.session.commit()
    return jsonify([a.to_dict() for a in rows])


@alert_bp.route('', methods=['POST'])
@jwt_required()
def create_alert():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    symbol = str(data.get('stock_symbol') or '').strip().upper()
    condition = str(data.get('condition') or '').strip().upper()
    if not symbol:
        return jsonify({"message": "Stock symbol is required"}), 400
    if condition not in ('ABOVE', 'BELOW'):
        return jsonify({"message": "Condition must be ABOVE or BELOW"}), 400
    try:
        target = float(data.get('target_price'))
    except (TypeError, ValueError):
        return jsonify({"message": "Target price must be a number"}), 400
    if not math.isfinite(target) or target <= 0:
        return jsonify({"message": "Target price must be greater than 0"}), 400
    if live_price(symbol) is None:
        return jsonify({"message": f"Could not get a live price for {symbol}"}), 400
    alert = PriceAlert(user_id=user_id, stock_symbol=symbol, condition=condition,
                       target_price=target, note=str(data.get('note') or '')[:200])
    db.session.add(alert)
    db.session.commit()
    return jsonify({"message": "Alert created", "alert": alert.to_dict()}), 201


@alert_bp.route('/<int:alert_id>', methods=['DELETE'])
@jwt_required()
def delete_alert(alert_id):
    user_id = int(get_jwt_identity())
    alert = PriceAlert.query.filter_by(id=alert_id, user_id=user_id).first()
    if not alert:
        return jsonify({"message": "Alert not found"}), 404
    db.session.delete(alert)
    db.session.commit()
    return jsonify({"message": "Alert deleted"})
