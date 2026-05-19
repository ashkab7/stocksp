from flask import Blueprint, request, jsonify

from flask_jwt_extended import (
    jwt_required,
    get_jwt_identity
)

from models.user import User
from models.holding import Holding
from models.transaction import Transaction

from database import db

from services.stock_service import get_stock_price

trade_bp = Blueprint('trade', __name__)


@trade_bp.route('/buy', methods=['POST'])
@jwt_required()
def buy_stock():

    user_id = get_jwt_identity()

    data = request.get_json()

    symbol = data.get('symbol')
    quantity = int(data.get('quantity'))

    stock_data = get_stock_price(symbol)

    current_price = stock_data['c']

    total_cost = current_price * quantity

    user = User.query.get(user_id)

    if user.wallet_balance < total_cost:

        return jsonify({
            "message": "Insufficient balance"
        }), 400

    holding = Holding.query.filter_by(
        user_id=user_id,
        stock_symbol=symbol
    ).first()

    if holding:

        total_shares = holding.quantity + quantity

        new_average =  (
                (holding.average_price * holding.quantity)
                +
                total_cost
            ) / total_shares

        holding.quantity = total_shares
        holding.average_price = new_average

    else:

        holding = Holding(
            user_id=user_id,
            stock_symbol=symbol,
            quantity=quantity,
            average_price=current_price
        )

        db.session.add(holding)

    user.wallet_balance -= total_cost

    transaction = Transaction(
        user_id=user_id,
        stock_symbol=symbol,
        transaction_type='BUY',
        quantity=quantity,
        price=current_price
    )

    db.session.add(transaction)

    db.session.commit()

    return jsonify({
        "message": "Stock purchased successfully",
        "remaining_balance": user.wallet_balance
    })