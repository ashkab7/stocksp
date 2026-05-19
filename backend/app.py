from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from database import db

app = Flask(__name__)

app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:stock123ka@localhost/stocksim'
app.config['JWT_SECRET_KEY'] = 'supersecretkey'

CORS(app)
JWTManager(app)

db.init_app(app)

from routes.auth_routes import auth_bp
from routes.stock_routes import stock_bp
from routes.trade_routes import trade_bp

app.register_blueprint(auth_bp)
app.register_blueprint(stock_bp)
app.register_blueprint(trade_bp)

with app.app_context():
    db.create_all()
@app.route('/')
def home():
    return {
        "message": "StockSim Backend Running"
    }
if __name__ == '__main__':
    app.run(debug=True)