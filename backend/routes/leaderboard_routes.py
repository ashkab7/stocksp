from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from models.user import User
from models.holding import Holding
from models.transaction import Transaction
from models.bot import BotAccount, BotHolding
from services.trading_service import live_prices, return_pct

leaderboard_bp = Blueprint('leaderboard', __name__)


@leaderboard_bp.route('', methods=['GET'])
@jwt_required()
def leaderboard():
    me = int(get_jwt_identity())
    users = User.query.all()
    holdings = Holding.query.all()
    bots = BotAccount.query.all()
    bot_holdings = BotHolding.query.all()

    prices = live_prices([h.stock_symbol for h in holdings] + [h.stock_symbol for h in bot_holdings])

    def value(rows):
        return sum(h.quantity * (prices.get(h.stock_symbol) or h.average_price) for h in rows)

    by_user, by_bot = {}, {}
    for h in holdings:
        by_user.setdefault(h.user_id, []).append(h)
    for h in bot_holdings:
        by_bot.setdefault(h.bot_id, []).append(h)

    trade_counts = {}
    for t in Transaction.query.with_entities(Transaction.user_id).all():
        trade_counts[t.user_id] = trade_counts.get(t.user_id, 0) + 1

    names = {u.id: u.username for u in users}
    entries = []
    for u in users:
        eq = u.wallet_balance + value(by_user.get(u.id, []))
        entries.append({
            "type": "user", "name": u.username, "is_me": u.id == me,
            "equity": eq, "initial": u.initial_balance,
            "return_pct": return_pct(eq, u.initial_balance),
            "positions": len(by_user.get(u.id, [])), "trades": trade_counts.get(u.id, 0),
        })
    for b in bots:
        eq = b.cash + value(by_bot.get(b.id, []))
        entries.append({
            "type": "bot", "name": f"{b.name} ({names.get(b.user_id, 'unknown')}'s bot)",
            "is_me": b.user_id == me, "strategy": b.strategy,
            "equity": eq, "initial": b.initial_balance,
            "return_pct": return_pct(eq, b.initial_balance),
            "positions": len(by_bot.get(b.id, [])), "trades": None,
        })

    entries.sort(key=lambda e: e["return_pct"], reverse=True)
    for i, e in enumerate(entries, 1):
        e["rank"] = i
    return jsonify(entries)
