from flask import Blueprint

trade_bp = Blueprint('trade', __name__)

@trade_bp.route('/trade-test')
def trade_test():
    return {
        "message": "Trade routes working"
    }