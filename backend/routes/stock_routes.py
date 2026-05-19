from flask import Blueprint, jsonify
from services.stock_service import get_stock_price

stock_bp = Blueprint('stock', __name__)


@stock_bp.route('/stock/<symbol>')
def stock(symbol):

    data = get_stock_price(symbol)

    return jsonify(data)