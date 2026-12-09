import os
from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from database import db
from models.user import User
from models.holding import Holding
from models.transaction import Transaction
from models.watchlist import Watchlist, WatchlistList
from models.order import Order
from models.snapshot import EquitySnapshot
from models.bot import BotAccount, BotHolding, BotTrade
from models.lesson_progress import LessonProgress
from models.history_result import HistoryResult
import os
import threading
import time

app = Flask(__name__)

def _database_url():
    # Order: DATABASE_URL env var, then backend/database_url.txt (git-ignored),
    # then a placeholder.
    url = os.environ.get('DATABASE_URL')
    if url:
        return url
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'database_url.txt')
    if os.path.exists(path):
        with open(path, encoding='utf-8') as f:
            line = f.readline().strip()
        if line:
            return line
    return 'mysql+pymysql://root:password@localhost/stocksim'


app.config['SQLALCHEMY_DATABASE_URI'] = _database_url()
app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {'pool_pre_ping': True}
app.config['JWT_SECRET_KEY'] = 'supersecretkey'

CORS(app)
JWTManager(app)

db.init_app(app)

from routes.auth_routes import auth_bp
from routes.stock_routes import stock_bp
from routes.trade_routes import trade_bp
from routes.watchlist_routes import watchlist_bp
from routes.order_routes import order_bp
from routes.bot_routes import bot_bp
from routes.leaderboard_routes import leaderboard_bp
from routes.learn_routes import learn_bp
from routes.alert_routes import alert_bp
from routes.history_sim_routes import history_sim_bp

app.register_blueprint(auth_bp)
app.register_blueprint(stock_bp, url_prefix='/stock')
app.register_blueprint(trade_bp, url_prefix='/trade')
app.register_blueprint(watchlist_bp, url_prefix='/watchlist')
app.register_blueprint(order_bp, url_prefix='/orders')
app.register_blueprint(bot_bp, url_prefix='/bot')
app.register_blueprint(leaderboard_bp, url_prefix='/leaderboard')
app.register_blueprint(learn_bp, url_prefix='/learn')
app.register_blueprint(alert_bp, url_prefix='/alerts')
app.register_blueprint(history_sim_bp, url_prefix='/history-sim')

from models.alert import PriceAlert

with app.app_context():
    db.create_all()

    # Lightweight migration for tables that existed before new columns were added.
    from sqlalchemy import inspect, text
    _cols = {c['name'] for c in inspect(db.engine).get_columns('watchlist')}
    if 'list_id' not in _cols:
        with db.engine.begin() as conn:
            conn.execute(text("ALTER TABLE watchlist ADD COLUMN list_id INT NULL"))
        print("Migrated: added watchlist.list_id")
    _cols = {c['name'] for c in inspect(db.engine).get_columns('transaction')}
    if 'order_type' not in _cols:
        with db.engine.begin() as conn:
            conn.execute(text("ALTER TABLE `transaction` ADD COLUMN order_type VARCHAR(12) DEFAULT 'MARKET'"))
        print("Migrated: added transaction.order_type")


# =========================================
# BACKGROUND WORKER
# Every minute: fill pending limit/stop orders whose price was hit.
# Every 30 minutes (per bot): run the AI bot's trading cycle.
# =========================================

def _background_worker():
    from services.trading_service import process_pending_orders
    from services.bot_service import run_due_bots
    from services.trading_service import check_price_alerts
    while True:
        try:
            with app.app_context():
                process_pending_orders()
                check_price_alerts()
                run_due_bots()
                db.session.remove()
        except Exception as e:
            print("Background worker error:", e)
        time.sleep(60)


def start_background_worker():
    threading.Thread(target=_background_worker, daemon=True, name='stocksim-worker').start()


if __name__ == '__main__':
    # With debug=True Flask runs this file twice (a watcher + the real server);
    # only start the worker inside the real server process.
    if os.environ.get('WERKZEUG_RUN_MAIN') == 'true' or os.environ.get('STOCKSIM_NO_RELOAD'):
        start_background_worker()
    app.run(debug=True, use_reloader=not os.environ.get('STOCKSIM_NO_RELOAD'))