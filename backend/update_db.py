from app import app
from database import db
from sqlalchemy import text

try:
    with app.app_context():
        with db.engine.connect() as conn:
            conn.execute(text("ALTER TABLE watchlist MODIFY COLUMN stock_symbol VARCHAR(30) NOT NULL;"))
            conn.commit()
        print("Database column modified successfully!")
except Exception as e:
    print("Database modification error:", e)
