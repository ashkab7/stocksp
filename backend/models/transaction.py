from database import db
from datetime import datetime

class Transaction(db.Model):

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    user_id = db.Column(
        db.Integer,
        nullable=False
    )

    stock_symbol = db.Column(
        db.String(20),
        nullable=False
    )

    transaction_type = db.Column(
        db.String(10),
        nullable=False
    )

    quantity = db.Column(
        db.Integer,
        nullable=False
    )

    price = db.Column(
        db.Float(precision=53),  # FLOAT(53) = DOUBLE in MySQL; plain FLOAT drops cents
        nullable=False
    )

    # MARKET / LIMIT / STOP / STOP_LIMIT / TRAILING / BRACKET
    order_type = db.Column(
        db.String(12),
        default='MARKET'
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )