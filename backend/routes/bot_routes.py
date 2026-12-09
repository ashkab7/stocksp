from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from database import db
from models.user import User
from models.holding import Holding
from models.transaction import Transaction
from models.bot import BotAccount, BotHolding, BotTrade
from models.snapshot import EquitySnapshot
from services.trading_service import live_prices, user_equity, return_pct
from services.bot_service import (
    STRATEGIES, UNIVERSE, MAX_POSITIONS, STOP_LOSS_PCT, TAKE_PROFIT_PCT, AUTO_RUN_MINUTES,
    create_or_reset_bot, run_bot_cycle, bot_equity, user_realized_stats,
)

bot_bp = Blueprint('bot', __name__)


def _fmt(dt):
    return dt.strftime("%Y-%m-%d %H:%M:%S") if dt else None


def _rules():
    return {
        "max_positions": MAX_POSITIONS,
        "stop_loss_pct": STOP_LOSS_PCT,
        "take_profit_pct": TAKE_PROFIT_PCT,
        "auto_run_minutes": AUTO_RUN_MINUTES,
    }


@bot_bp.route('/strategies')
def strategies():
    return jsonify({"strategies": STRATEGIES, "regions": list(UNIVERSE.keys()), "rules": _rules()})


@bot_bp.route('', methods=['GET'])
@jwt_required()
def status():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    bot = BotAccount.query.filter_by(user_id=user_id).first()
    if not bot:
        return jsonify({"exists": False, "strategies": STRATEGIES, "rules": _rules()})

    bot_holdings = BotHolding.query.filter_by(bot_id=bot.id).all()
    user_holdings = Holding.query.filter_by(user_id=user_id).all()
    prices = live_prices([h.stock_symbol for h in bot_holdings] + [h.stock_symbol for h in user_holdings])

    b_eq = bot_equity(bot, prices)
    u_eq = user_equity(user, prices)
    u_start = bot.user_start_equity or u_eq

    bot_trades = BotTrade.query.filter_by(bot_id=bot.id).order_by(BotTrade.created_at.desc()).all()
    closed = [t for t in bot_trades if t.side == 'SELL']
    bot_wins = sum(1 for t in closed if (t.realized_pnl or 0) > 0)

    user_tx = Transaction.query.filter_by(user_id=user_id).all()
    user_tx_since = [t for t in user_tx if t.created_at and t.created_at >= bot.created_at]
    u_stats = user_realized_stats(user_tx)

    # ---- race chart: both returns measured from the bot's start ----
    bot_snaps = EquitySnapshot.query.filter_by(owner_type='bot', owner_id=bot.id) \
        .order_by(EquitySnapshot.created_at).all()
    user_snaps = EquitySnapshot.query.filter(
        EquitySnapshot.owner_type == 'user', EquitySnapshot.owner_id == user_id,
        EquitySnapshot.created_at >= bot.created_at).order_by(EquitySnapshot.created_at).all()

    series = [{"time": _fmt(bot.created_at), "bot": 0.0, "user": 0.0}]
    ui = 0
    last_user = 0.0
    for s in bot_snaps:
        while ui < len(user_snaps) and user_snaps[ui].created_at <= s.created_at:
            last_user = return_pct(user_snaps[ui].equity, u_start)
            ui += 1
        series.append({"time": _fmt(s.created_at),
                       "bot": round(return_pct(s.equity, bot.initial_balance), 3),
                       "user": round(last_user, 3)})

    bot_ret = return_pct(b_eq, bot.initial_balance)
    user_ret = return_pct(u_eq, u_start)

    return jsonify({
        "exists": True,
        "bot": {
            "name": bot.name,
            "strategy": bot.strategy,
            "strategy_info": STRATEGIES.get(bot.strategy),
            "region": bot.region,
            "cash": bot.cash,
            "initial_balance": bot.initial_balance,
            "equity": b_eq,
            "return_pct": bot_ret,
            "created_at": _fmt(bot.created_at),
            "last_run_at": _fmt(bot.last_run_at),
            "trade_count": len(bot_trades),
            "closed_trades": len(closed),
            "win_rate": (bot_wins / len(closed) * 100) if closed else None,
            "realized_pnl": sum(t.realized_pnl or 0 for t in closed),
            "holdings": [{
                "symbol": h.stock_symbol,
                "quantity": h.quantity,
                "average_price": h.average_price,
                "current_price": prices.get(h.stock_symbol) or h.average_price,
            } for h in bot_holdings],
            "trades": [{
                "symbol": t.stock_symbol, "side": t.side, "quantity": t.quantity,
                "price": t.price, "reason": t.reason, "realized_pnl": t.realized_pnl,
                "created_at": _fmt(t.created_at),
            } for t in bot_trades[:100]],
        },
        "user": {
            "username": user.username,
            "equity": u_eq,
            "start_equity": u_start,
            "return_pct": user_ret,
            "all_time_return_pct": return_pct(u_eq, user.initial_balance),
            "trades_since_bot_start": len(user_tx_since),
            "closed_trades": u_stats['closed_trades'],
            "win_rate": u_stats['win_rate'],
            "realized_pnl": u_stats['realized_pnl'],
        },
        "leader": "bot" if bot_ret > user_ret else ("user" if user_ret > bot_ret else "tie"),
        "series": series,
        "rules": _rules(),
        "strategies": STRATEGIES,
    })


@bot_bp.route('/create', methods=['POST'])
@jwt_required()
def create():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    data = request.get_json(silent=True) or {}
    bot = create_or_reset_bot(user, data.get('strategy', 'balanced'),
                              data.get('region', 'US'), data.get('name'))
    trades = run_bot_cycle(bot)
    return jsonify({"message": f"{bot.name} is live and made {len(trades)} trade(s)"}), 201


@bot_bp.route('/reset', methods=['POST'])
@jwt_required()
def reset():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    bot = BotAccount.query.filter_by(user_id=user_id).first()
    if not bot:
        return jsonify({"message": "No bot yet"}), 404
    data = request.get_json(silent=True) or {}
    bot = create_or_reset_bot(user, data.get('strategy', bot.strategy),
                              data.get('region', bot.region), data.get('name', bot.name))
    trades = run_bot_cycle(bot)
    return jsonify({"message": f"Race restarted. {bot.name} made {len(trades)} trade(s)"})


@bot_bp.route('/run', methods=['POST'])
@jwt_required()
def run_now():
    user_id = int(get_jwt_identity())
    bot = BotAccount.query.filter_by(user_id=user_id).first()
    if not bot:
        return jsonify({"message": "No bot yet"}), 404
    trades = run_bot_cycle(bot)
    if not trades:
        return jsonify({"message": "Bot analysed the market and decided to hold (no trades)."})
    return jsonify({"message": f"Bot made {len(trades)} trade(s)"})
