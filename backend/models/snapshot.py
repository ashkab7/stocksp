from database import db
from datetime import datetime


class EquitySnapshot(db.Model):
    """Point-in-time total account value, used for performance charts.

    owner_type is 'user' or 'bot'; owner_id is the user id or bot account id.
    """

    id = db.Column(db.Integer, primary_key=True)
    owner_type = db.Column(db.String(10), nullable=False)
    owner_id = db.Column(db.Integer, nullable=False)
    equity = db.Column(db.Float(precision=53), nullable=False)
    return_pct = db.Column(db.Float(precision=53), nullable=False, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)

    __table_args__ = (db.Index('ix_snapshot_owner', 'owner_type', 'owner_id'),)
