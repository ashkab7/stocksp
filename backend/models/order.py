from database import db
from datetime import datetime


class Order(db.Model):
    """A pending (conditional) order that executes when its trigger price is hit.

    side:        BUY / SELL
    order_type:  LIMIT    -> BUY fills at or below target, SELL fills at or above target (take-profit)
                 STOP     -> BUY fills at or above target (breakout), SELL fills at or below (stop-loss)
                 STOP_LIMIT -> when the stop (target_price) is hit it becomes a limit order at limit_price
                 TRAILING -> SELL only: stop that follows the price up, trail_pct below the highest price seen
    oco_group:   orders sharing a group are One-Cancels-Other (e.g. stop-loss + take-profit bracket)
    status:      PENDING / FILLED / CANCELLED / REJECTED
    """

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False, index=True)
    stock_symbol = db.Column(db.String(30), nullable=False)
    side = db.Column(db.String(4), nullable=False)
    order_type = db.Column(db.String(10), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    target_price = db.Column(db.Float(precision=53), nullable=False)
    limit_price = db.Column(db.Float(precision=53))
    stop_triggered = db.Column(db.Boolean, default=False)
    trail_pct = db.Column(db.Float(precision=53))
    peak_price = db.Column(db.Float(precision=53))
    oco_group = db.Column(db.String(40), index=True)
    status = db.Column(db.String(10), nullable=False, default='PENDING', index=True)
    filled_price = db.Column(db.Float(precision=53))
    note = db.Column(db.String(255))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "symbol": self.stock_symbol,
            "side": self.side,
            "order_type": self.order_type,
            "quantity": self.quantity,
            "target_price": self.target_price,
            "limit_price": self.limit_price,
            "stop_triggered": bool(self.stop_triggered),
            "trail_pct": self.trail_pct,
            "peak_price": self.peak_price,
            "oco_group": self.oco_group,
            "status": self.status,
            "filled_price": self.filled_price,
            "note": self.note,
            "created_at": self.created_at.strftime("%Y-%m-%d %H:%M:%S") if self.created_at else None,
            "updated_at": self.updated_at.strftime("%Y-%m-%d %H:%M:%S") if self.updated_at else None,
        }
