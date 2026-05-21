from flask import Blueprint, request, jsonify
from models.user import User
from database import db
import bcrypt

from flask_jwt_extended import (
    create_access_token,
    jwt_required,
    get_jwt_identity
)

auth_bp = Blueprint('auth', __name__)

# REGISTER
@auth_bp.route('/register', methods=['POST'])
def register():

    data = request.get_json()

    username = data.get('username')
    email = data.get('email')
    password = data.get('password')
    wallet_balance = float(data.get('wallet_balance', 100000))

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
    data = request.get_json()
    amount = float(data.get('amount', 0))
    
    user = User.query.get(user_id)
    if not user:
        return jsonify({"message": "User not found"}), 404

    user.wallet_balance += amount
    user.initial_balance += amount
    
    if user.wallet_balance < 0:
        return jsonify({"message": "Insufficient balance"}), 400
        
    db.session.commit()
    
    return jsonify({"message": "Balance updated successfully", "new_balance": user.wallet_balance}), 200