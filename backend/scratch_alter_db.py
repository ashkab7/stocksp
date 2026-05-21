from app import app
from database import db
from sqlalchemy import text

with app.app_context():
    try:
        db.session.execute(text("ALTER TABLE user ADD COLUMN initial_balance FLOAT DEFAULT 100000;"))
        db.session.execute(text("UPDATE user SET initial_balance = wallet_balance;"))
        db.session.commit()
        print("Database altered successfully")
    except Exception as e:
        print(f"Error: {e}")
        db.session.rollback()
