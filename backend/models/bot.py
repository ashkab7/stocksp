from database import db
from datetime import datetime


class BotAccount(db.Model):
    """Each user gets one AI trading bot with its own simulated cash and holdings."""

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False, unique=True)
    name = db.Column(db.String(60), nullable=False, default='StockBot')
    strategy = db.Column(db.String(20), nullable=False, default='balanced')
    region = db.Column(db.String(10), nullable=False, default='US')
    cash = db.Column(db.Float(precision=53), nullable=False)
    initial_balance = db.Column(db.Float(precision=53), nullable=False)
    # The user's account value when this bot (re)started, so both race from the same line.
    user_start_equity = db.Column(db.Float(precision=53), nullable=False, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_run_at = db.Column(db.DateTime)


class BotHolding(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    bot_id = db.Column(db.Integer, nullable=False, index=True)
    stock_symbol = db.Column(db.String(30), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    average_price = db.Column(db.Float(precision=53), nullable=False)


class BotTrade(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    bot_id = db.Column(db.Integer, nullable=False, index=True)
    stock_symbol = db.Column(db.String(30), nullable=False)
    side = db.Column(db.String(4), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    price = db.Column(db.Float(precision=53), nullable=False)
    reason = db.Column(db.String(500))
    realized_pnl = db.Column(db.Float(precision=53))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
