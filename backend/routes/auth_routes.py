from flask import Blueprint, request, jsonify
from models.user import User
from database import db
import bcrypt

from flask_jwt_extended import (
    create_access_token
)

auth_bp = Blueprint('auth', __name__)

# REGISTER
@auth_bp.route('/register', methods=['POST'])
def register():

    data = request.get_json()

    username = data.get('username')
    email = data.get('email')
    password = data.get('password')

    existing_user = User.query.filter_by(
        email=email
    ).first()

    if existing_user:
        return jsonify({
            "message": "Email already exists"
        }), 400

    hashed_password = bcrypt.hashpw(
        password.encode('utf-8'),
        bcrypt.gensalt()
    )

    new_user = User(
        username=username,
        email=email,
        password_hash=hashed_password.decode('utf-8')
    )

    db.session.add(new_user)
    db.session.commit()

    return jsonify({
        "message": "User registered successfully"
    }), 201


# LOGIN
@auth_bp.route('/login', methods=['POST'])
def login():

    data = request.get_json()

    email = data.get('email')
    password = data.get('password')

    user = User.query.filter_by(
        email=email
    ).first()

    if not user:
        return jsonify({
            "message": "Invalid email"
        }), 401

    password_correct = bcrypt.checkpw(
        password.encode('utf-8'),
        user.password_hash.encode('utf-8')
    )

    if not password_correct:
        return jsonify({
            "message": "Invalid password"
        }), 401

    access_token = create_access_token(
        identity=user.id
    )

    return jsonify({
        "message": "Login successful",
        "token": access_token,
        "username": user.username,
        "wallet_balance": user.wallet_balance
    }), 200