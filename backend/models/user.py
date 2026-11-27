from database import db

class User(db.Model):
    id = db.Column(
        db.Integer,
        primary_key=True
    )

    username = db.Column(
        db.String(100),
        nullable=False
    )

    email = db.Column(
        db.String(255),
        unique=True,
        nullable=False
    )

    password_hash = db.Column(
        db.Text,
        nullable=False
    )

    wallet_balance = db.Column(
        db.Float(precision=53),  # FLOAT(53) = DOUBLE in MySQL; plain FLOAT drops cents
        default=100000
    )

    initial_balance = db.Column(
        db.Float(precision=53),  # FLOAT(53) = DOUBLE in MySQL; plain FLOAT drops cents
        default=100000
    )