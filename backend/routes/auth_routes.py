from flask import Blueprint, request, jsonify
from models.user import User
from database import db
import bcrypt

from flask_jwt_extended import (
    create_access_token,
    jwt_required,
    get_jwt_identity
)

import math
import re
from sqlalchemy import func

auth_bp = Blueprint('auth', __name__)


def _to_number(value):
    """Return value as a finite float, or None if it isn't one."""
    if isinstance(value, bool):
        return None
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    return number if math.isfinite(number) else None

# REGISTER
@auth_bp.route('/register', methods=['POST'])
def register():

    data = request.get_json(silent=True) or {}

    username = str(data.get('username') or '').strip()
    email = str(data.get('email') or '').strip()
    password = data.get('password')

    if not username or not email or not password or not isinstance(password, str):
        return jsonify({
            "message": "Username, email and password are required"
        }), 400

    if not re.fullmatch(r'[A-Za-z0-9_.]{3,30}', username):
        return jsonify({
            "message": "Username must be 3-30 characters: letters, numbers, _ or ."
        }), 400

    if '@' not in email:
        return jsonify({"message": "Enter a valid email address"}), 400

    if len(password) < 6:
        return jsonify({"message": "Password must be at least 6 characters"}), 400

    if User.query.filter(func.lower(User.username) == username.lower()).first():
        return jsonify({"message": "That username is taken"}), 400

    raw_balance = data.get('wallet_balance')
    if raw_balance in (None, ''):
        raw_balance = 100000
    wallet_balance = _to_number(raw_balance)

    if wallet_balance is None or wallet_balance < 0:
        return jsonify({
            "message": "Initial balance must be a number of 0 or more"
        }), 400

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
        password_hash=hashed_password.decode('utf-8'),
        wallet_balance=wallet_balance,
        initial_balance=wallet_balance
    )

    db.session.add(new_user)
    db.session.commit()

    return jsonify({
        "message": "User registered successfully"
    }), 201


# LOGIN
@auth_bp.route('/login', methods=['POST'])
def login():

    data = request.get_json(silent=True) or {}

    # One field accepts either a username or an email address.
    identifier = str(data.get('login') or data.get('email') or data.get('username') or '').strip()
    password = data.get('password')

    if not identifier or not password or not isinstance(password, str):
        return jsonify({
            "message": "Username or email, and password are required"
        }), 400

    if '@' in identifier:
        user = User.query.filter(func.lower(User.email) == identifier.lower()).first()
    else:
        matches = User.query.filter(func.lower(User.username) == identifier.lower()).all()
        if len(matches) > 1:
            # Older accounts could share a username; only the email is unique for them.
            return jsonify({
                "message": "More than one account uses this username. Please log in with your email."
            }), 400
        user = matches[0] if matches else None

    # Same message for both cases so the login form doesn't reveal which emails exist.
    if not user or not bcrypt.checkpw(
        password.encode('utf-8'),
        user.password_hash.encode('utf-8')
    ):
        return jsonify({
            "message": "Incorrect username/email or password"
        }), 401

    access_token = create_access_token(
    identity=str(user.id)
)

    return jsonify({
        "message": "Login successful",
        "token": access_token,
        "username": user.username,
        "wallet_balance": user.wallet_balance
    }), 200

# UPDATE WALLET
@auth_bp.route('/update-balance', methods=['POST'])
@jwt_required()
def update_balance():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    amount = _to_number(data.get('amount'))

    if amount is None or amount == 0:
        return jsonify({"message": "Amount must be a non-zero number"}), 400

    user = User.query.get(user_id)
    if not user:
        return jsonify({"message": "User not found"}), 404

    if user.wallet_balance + amount < 0:
        return jsonify({"message": "Insufficient balance"}), 400

    user.wallet_balance += amount
    user.initial_balance += amount

    db.session.commit()
    
    return jsonify({"message": "Balance updated successfully", "new_balance": user.wallet_balance}), 200