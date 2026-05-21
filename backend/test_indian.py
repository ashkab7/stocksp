import requests

API_KEY = 'd867n91r01qnvdehbu0gd867n91r01qnvdehbu10'

def test_indian_stock():
    symbols = ['RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'RELIANCE.BO']
    for sym in symbols:
        res = requests.get(f'https://finnhub.io/api/v1/quote?symbol={sym}&token={API_KEY}')
        print(f"Quote {sym}:", res.json())
        
def test_indian_search():
    res = requests.get(f'https://finnhub.io/api/v1/search?q=reliance&token={API_KEY}')
    print("Search Reliance:", res.json())

if __name__ == '__main__':
    test_indian_stock()
    test_indian_search()
