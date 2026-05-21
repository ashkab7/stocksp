from app import app
from database import db
from models.user import User
import bcrypt

with app.app_context():
    user = User.query.filter_by(email='ash@gmail.com').first()
    if user:
        hashed_password = bcrypt.hashpw('stock123'.encode('utf-8'), bcrypt.gensalt())
        user.password_hash = hashed_password.decode('utf-8')
        db.session.commit()
        print("Password reset successfully for ash@gmail.com")
