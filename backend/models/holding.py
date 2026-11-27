from database import db

class Holding(db.Model):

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

    quantity = db.Column(
        db.Integer,
        nullable=False
    )

    average_price = db.Column(
        db.Float(precision=53),  # FLOAT(53) = DOUBLE in MySQL; plain FLOAT drops cents
        nullable=False
    )