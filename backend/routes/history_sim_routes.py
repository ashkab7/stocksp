import math

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func

from database import db
from models.user import User
from models.history_result import HistoryResult
from data.history_scenarios import SCENARIOS, SCENARIO_BY_ID, starting_cash
from services.history_sim_service import scenario_prices

history_sim_bp = Blueprint('history_sim', __name__)

PUBLIC_FIELDS = ('id', 'region', 'title', 'year', 'start', 'end', 'difficulty', 'tagline', 'intro')


@history_sim_bp.route('/scenarios')
def list_scenarios():
    # No events or outcomes here, so the list doesn't spoil anything.
    return jsonify([{**{k: s[k] for k in PUBLIC_FIELDS}, "index_name": s['index']['name'],
                     "start_cash": starting_cash(s), "stock_count": len(s['stocks'])} for s in SCENARIOS])


@history_sim_bp.route('/scenarios/<sid>')
def get_scenario(sid):
    s = SCENARIO_BY_ID.get(sid)
    if not s:
        return jsonify({"message": "Scenario not found"}), 404
    return jsonify({**s, "start_cash": starting_cash(s)})


@history_sim_bp.route('/scenarios/<sid>/prices')
def get_prices(sid):
    data = scenario_prices(sid, refresh=bool(request.args.get('refresh')))
    if data is None:
        return jsonify({"message": "Scenario not found"}), 404
    if data.get('error'):
        return jsonify({"message": data['error']}), 502
    return jsonify(data)


@history_sim_bp.route('/results', methods=['GET'])
@jwt_required()
def my_results():
    user_id = int(get_jwt_identity())
    rows = HistoryResult.query.filter_by(user_id=user_id).order_by(HistoryResult.created_at.desc()).all()
    best = {}
    for r in rows:
        if r.scenario_id not in best or r.return_pct > best[r.scenario_id]['return_pct']:
            best[r.scenario_id] = {
                "return_pct": r.return_pct, "index_return_pct": r.index_return_pct,
                "final_equity": r.final_equity, "trades": r.trades,
                "beat_index": r.return_pct > r.index_return_pct,
                "played_at": r.created_at.strftime("%Y-%m-%d %H:%M"),
            }
    return jsonify({"best": best, "plays": len(rows)})


@history_sim_bp.route('/results', methods=['POST'])
@jwt_required()
def save_result():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    s = SCENARIO_BY_ID.get(str(data.get('scenario_id') or ''))
    if not s:
        return jsonify({"message": "Scenario not found"}), 404
    try:
        final_equity = float(data.get('final_equity'))
        index_ret = float(data.get('index_return_pct'))
        trades = int(data.get('trades') or 0)
    except (TypeError, ValueError):
        return jsonify({"message": "Invalid result"}), 400
    if not (math.isfinite(final_equity) and math.isfinite(index_ret)) or final_equity < 0:
        return jsonify({"message": "Invalid result"}), 400
    cash = starting_cash(s)
    row = HistoryResult(user_id=user_id, scenario_id=s['id'], start_cash=cash, final_equity=final_equity,
                        return_pct=(final_equity - cash) / cash * 100, index_return_pct=index_ret, trades=trades)
    db.session.add(row)
    db.session.commit()
    return jsonify({"message": "Result saved", "return_pct": row.return_pct}), 201


@history_sim_bp.route('/leaderboard/<sid>')
@jwt_required()
def scenario_leaderboard(sid):
    if sid not in SCENARIO_BY_ID:
        return jsonify({"message": "Scenario not found"}), 404
    best = db.session.query(HistoryResult.user_id, func.max(HistoryResult.return_pct)) \
        .filter(HistoryResult.scenario_id == sid).group_by(HistoryResult.user_id).all()
    names = {u.id: u.username for u in User.query.filter(User.id.in_([b[0] for b in best])).all()} if best else {}
    rows = sorted(({"name": names.get(uid, '?'), "return_pct": ret} for uid, ret in best),
                  key=lambda r: r['return_pct'], reverse=True)[:10]
    return jsonify(rows)
