from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.watchlist import Watchlist, WatchlistList
from database import db
from services.stock_service import get_stock_prices_batch

watchlist_bp = Blueprint('watchlist', __name__)

DEFAULT_LIST_NAME = 'My Watchlist'


def _list_id(data_or_args, user_id):
    """Return (list_id or None for default, error_response)."""
    raw = data_or_args.get('list_id')
    if raw in (None, '', 'default', 0, '0'):
        return None, None
    try:
        list_id = int(raw)
    except (TypeError, ValueError):
        return None, (jsonify({"message": "Invalid list"}), 400)
    if not WatchlistList.query.filter_by(id=list_id, user_id=user_id).first():
        return None, (jsonify({"message": "Watchlist not found"}), 404)
    return list_id, None


# ---- default list (used by the star buttons on Dashboard / Market) ----

@watchlist_bp.route('', methods=['GET'])
@jwt_required()
def get_watchlist():
    user_id = int(get_jwt_identity())
    list_id, err = _list_id(request.args, user_id)
    if err:
        return err
    rows = Watchlist.query.filter_by(user_id=user_id, list_id=list_id).all()
    return jsonify([w.stock_symbol for w in rows]), 200


@watchlist_bp.route('/add', methods=['POST'])
@jwt_required()
def add_watchlist():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    symbol = str(data.get('symbol') or '').strip()
    if not symbol:
        return jsonify({"message": "Symbol is required"}), 400
    list_id, err = _list_id(data, user_id)
    if err:
        return err

    if Watchlist.query.filter_by(user_id=user_id, stock_symbol=symbol, list_id=list_id).first():
        return jsonify({"message": "Already in watchlist"}), 400

    db.session.add(Watchlist(user_id=user_id, stock_symbol=symbol, list_id=list_id))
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
    list_id, err = _list_id(data, user_id)
    if err:
        return err

    watch = Watchlist.query.filter_by(user_id=user_id, stock_symbol=symbol, list_id=list_id).first()
    if watch:
        db.session.delete(watch)
        db.session.commit()
    return jsonify({"message": "Removed from watchlist"}), 200


# ---- multiple named lists ----

@watchlist_bp.route('/lists', methods=['GET'])
@jwt_required()
def get_lists():
    """All of the user's watchlists with their symbols. ?prices=1 adds live quotes."""
    user_id = int(get_jwt_identity())
    rows = Watchlist.query.filter_by(user_id=user_id).all()
    lists = [{"id": None, "name": DEFAULT_LIST_NAME, "is_default": True, "symbols": []}]
    by_id = {}
    for wl in WatchlistList.query.filter_by(user_id=user_id).order_by(WatchlistList.id).all():
        entry = {"id": wl.id, "name": wl.name, "is_default": False, "symbols": []}
        lists.append(entry)
        by_id[wl.id] = entry
    for r in rows:
        target = by_id.get(r.list_id, lists[0]) if r.list_id else lists[0]
        target["symbols"].append(r.stock_symbol)

    if request.args.get('prices'):
        all_symbols = list({s for l in lists for s in l["symbols"]})
        quotes = {q['symbol']: q for q in get_stock_prices_batch(all_symbols)}
        for l in lists:
            l["quotes"] = [{"symbol": s, **{k: quotes.get(s, {}).get(k) for k in ('c', 'dp', 'o', 'h', 'l', 'pc')}}
                           for s in l["symbols"]]
    return jsonify(lists)


@watchlist_bp.route('/lists', methods=['POST'])
@jwt_required()
def create_list():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    name = str(data.get('name') or '').strip()[:60]
    if not name:
        return jsonify({"message": "Name is required"}), 400
    if name == DEFAULT_LIST_NAME or WatchlistList.query.filter_by(user_id=user_id, name=name).first():
        return jsonify({"message": "You already have a list with that name"}), 400
    wl = WatchlistList(user_id=user_id, name=name)
    db.session.add(wl)
    db.session.commit()
    return jsonify({"message": "Watchlist created", "id": wl.id, "name": wl.name}), 201


@watchlist_bp.route('/lists/<int:list_id>', methods=['PUT'])
@jwt_required()
def rename_list(list_id):
    user_id = int(get_jwt_identity())
    wl = WatchlistList.query.filter_by(id=list_id, user_id=user_id).first()
    if not wl:
        return jsonify({"message": "Watchlist not found"}), 404
    name = str((request.get_json(silent=True) or {}).get('name') or '').strip()[:60]
    if not name:
        return jsonify({"message": "Name is required"}), 400
    wl.name = name
    db.session.commit()
    return jsonify({"message": "Renamed"})


@watchlist_bp.route('/lists/<int:list_id>', methods=['DELETE'])
@jwt_required()
def delete_list(list_id):
    user_id = int(get_jwt_identity())
    wl = WatchlistList.query.filter_by(id=list_id, user_id=user_id).first()
    if not wl:
        return jsonify({"message": "Watchlist not found"}), 404
    Watchlist.query.filter_by(user_id=user_id, list_id=list_id).delete()
    db.session.delete(wl)
    db.session.commit()
    return jsonify({"message": "Watchlist deleted"})
