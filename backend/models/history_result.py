from database import db
from datetime import datetime


class HistoryResult(db.Model):
    """A finished Time Machine run."""
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False, index=True)
    scenario_id = db.Column(db.String(60), nullable=False)
    start_cash = db.Column(db.Float(precision=53), nullable=False)
    final_equity = db.Column(db.Float(precision=53), nullable=False)
    return_pct = db.Column(db.Float(precision=53), nullable=False)
    index_return_pct = db.Column(db.Float(precision=53), nullable=False)
    trades = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
