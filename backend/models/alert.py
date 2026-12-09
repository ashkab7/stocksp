from database import db
from datetime import datetime


class PriceAlert(db.Model):
    """Notify the user when a stock crosses a price. condition: ABOVE / BELOW."""
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False, index=True)
    stock_symbol = db.Column(db.String(30), nullable=False)
    condition = db.Column(db.String(5), nullable=False)
    target_price = db.Column(db.Float(precision=53), nullable=False)
    note = db.Column(db.String(200))
    triggered = db.Column(db.Boolean, default=False, index=True)
    triggered_price = db.Column(db.Float(precision=53))
    triggered_at = db.Column(db.DateTime)
    seen = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        fmt = lambda d: d.strftime("%Y-%m-%d %H:%M:%S") if d else None
        return {
            "id": self.id, "symbol": self.stock_symbol, "condition": self.condition,
            "target_price": self.target_price, "note": self.note, "triggered": self.triggered,
            "triggered_price": self.triggered_price, "triggered_at": fmt(self.triggered_at),
            "seen": self.seen, "created_at": fmt(self.created_at),
        }
