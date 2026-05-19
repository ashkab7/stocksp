import requests

API_KEY = 'd867n91r01qnvdehbu0gd867n91r01qnvdehbu10'


def get_stock_price(symbol):

    url = f'https://finnhub.io/api/v1/quote?symbol={symbol}&token={API_KEY}'

    response = requests.get(url)

    return response.json()