from flask import Blueprint

stock_bp = Blueprint('stock', __name__)

@stock_bp.route('/stock-test')
def stock_test():
    return {
        "message": "Stock routes working"
    }