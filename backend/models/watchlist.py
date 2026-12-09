from database import db


class WatchlistList(db.Model):
    """A named watchlist. Stocks with list_id = NULL belong to the default 'My Watchlist'."""
    __tablename__ = 'watchlist_list'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False, index=True)
    name = db.Column(db.String(60), nullable=False)


class Watchlist(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    stock_symbol = db.Column(db.String(30), nullable=False)
    list_id = db.Column(db.Integer, nullable=True, index=True)
