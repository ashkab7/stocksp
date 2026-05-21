import requests

def test_search():
    url = "https://query2.finance.yahoo.com/v1/finance/search?q=reliance"
    headers = {'User-Agent': 'Mozilla/5.0'}
    response = requests.get(url, headers=headers)
    print("Search Result:", response.json().get('quotes', [])[:2])

import yfinance as yf
def test_history():
    ticker = yf.Ticker("RELIANCE.NS")
    hist = ticker.history(period="1y")
    data = []
    for date, row in hist.iterrows():
        data.append({
            "date": date.strftime("%Y-%m-%d"),
            "price": row["Close"]
        })
    print("History Data:", data[:2], data[-2:])

test_search()
test_history()
