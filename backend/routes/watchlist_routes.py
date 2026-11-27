from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.watchlist import Watchlist
from database import db

watchlist_bp = Blueprint('watchlist', __name__)

@watchlist_bp.route('', methods=['GET'])
@jwt_required()
def get_watchlist():
    user_id = int(get_jwt_identity())
    watchlists = Watchlist.query.filter_by(user_id=user_id).all()
    return jsonify([w.stock_symbol for w in watchlists]), 200

@watchlist_bp.route('/add', methods=['POST'])
@jwt_required()
def add_watchlist():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    symbol = str(data.get('symbol') or '').strip()
    if not symbol:
        return jsonify({"message": "Symbol is required"}), 400
    
    if Watchlist.query.filter_by(user_id=user_id, stock_symbol=symbol).first():
        return jsonify({"message": "Already in watchlist"}), 400
        
    new_watch = Watchlist(user_id=user_id, stock_symbol=symbol)
    db.session.add(new_watch)
    db.session.commit()
    return jsonify({"message": "Added to watchlist"}), 201

@watchlist_bp.route('/remove', methods=['POST'])
@jwt_required()
def remove_watchlist():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    symbol = str(data.get('symbol') or '').strip()
    if not symbol:
        return jsonify({"message": "Symbol is required"}), 400
    
    watch = Watchlist.query.filter_by(user_id=user_id, stock_symbol=symbol).first()
    if watch:
        db.session.delete(watch)
        db.session.commit()
    return jsonify({"message": "Removed from watchlist"}), 200
