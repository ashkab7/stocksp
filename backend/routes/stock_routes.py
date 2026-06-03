from flask import Blueprint, jsonify, request

from flask_jwt_extended import (
    jwt_required,
    get_jwt_identity
)

from models.holding import Holding
from models.user import User
from models.transaction import Transaction

from services.stock_service import (
    get_stock_price,
    get_stock_prices_batch,
    search_stocks,
    get_market_news,
    get_stock_history,
)

stock_bp = Blueprint('stock', __name__)


# =========================================
# BATCH PRICES (must be before /<symbol>)
# =========================================

@stock_bp.route('/batch', methods=['POST'])
def batch_prices():
    symbols = request.json.get('symbols', []) if request.is_json else []
    return jsonify(get_stock_prices_batch(symbols))


# =========================================
# LIVE STOCK PRICE API
# =========================================

@stock_bp.route('/<symbol>')
def stock_price(symbol):

    data = get_stock_price(symbol)

    return jsonify(data)


# =========================================
# SEARCH STOCKS
# =========================================

@stock_bp.route('/search/<query>')
def search(query):
    data = search_stocks(query)
    return jsonify(data)


# =========================================
# HISTORICAL DATA
# =========================================

@stock_bp.route('/history/<symbol>')
def history(symbol):
    from flask import request
    period = request.args.get('period', '2y')
    interval = request.args.get('interval', '1d')
    data = get_stock_history(symbol, period=period, interval=interval)
    return jsonify(data)

# =========================================
# MARKET NEWS
# =========================================

@stock_bp.route('/news')
def market_news():
    from flask import request
    region = request.args.get('region', 'US')
    data = get_market_news(region)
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

        stock_data = get_stock_price(holding.stock_symbol)
        live = stock_data.get('c') if stock_data else None
        current_price = live if live and live > 0 else holding.average_price

        portfolio_data.append({

            "symbol": holding.stock_symbol,

            "quantity": holding.quantity,

            "average_price": holding.average_price,

            "current_price": current_price

        })

    return jsonify({

        "wallet_balance": user.wallet_balance,

        "initial_balance": user.initial_balance,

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