from app import app
from database import db
from models.user import User

with app.app_context():
    users = User.query.all()
    for u in users:
        print(f"Username: {u.username}, Email: {u.email}")
