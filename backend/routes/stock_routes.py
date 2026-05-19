from flask import Blueprint, jsonify

from flask_jwt_extended import (
    jwt_required,
    get_jwt_identity
)

from models.holding import Holding
from models.user import User
from models.transaction import Transaction

from services.stock_service import get_stock_price

stock_bp = Blueprint('stock', __name__)


# =========================================
# LIVE STOCK PRICE API
# =========================================

@stock_bp.route('/stock/<symbol>')
def stock_price(symbol):

    data = get_stock_price(symbol)

    return jsonify(data)


# =========================================
# PORTFOLIO
# =========================================

@stock_bp.route('/portfolio')
@jwt_required()
def portfolio():

    user_id = int(get_jwt_identity())

    user = User.query.get(user_id)

    holdings = Holding.query.filter_by(
        user_id=user_id
    ).all()

    portfolio_data = []

    for holding in holdings:

        portfolio_data.append({

            "symbol": holding.stock_symbol,

            "quantity": holding.quantity,

            "average_price": holding.average_price

        })

    return jsonify({

        "wallet_balance": user.wallet_balance,

        "holdings": portfolio_data

    })


# =========================================
# TRANSACTION HISTORY
# =========================================

@stock_bp.route('/transactions')
@jwt_required()
def transactions():

    user_id = int(get_jwt_identity())

    transactions = Transaction.query.filter_by(
        user_id=user_id
    ).order_by(
        Transaction.created_at.desc()
    ).all()

    transaction_data = []

    for tx in transactions:

        transaction_data.append({

            "symbol": tx.stock_symbol,

            "type": tx.transaction_type,

            "quantity": tx.quantity,

            "price": tx.price,

            "created_at": tx.created_at.strftime(
                "%Y-%m-%d %H:%M:%S"
            )

        })

    return jsonify(transaction_data)