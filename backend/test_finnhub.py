import requests

API_KEY = 'd867n91r01qnvdehbu0gd867n91r01qnvdehbu10'

def test_search():
    res = requests.get(f'https://finnhub.io/api/v1/search?q=apple&token={API_KEY}')
    print("Search:", res.json())

def test_news():
    res = requests.get(f'https://finnhub.io/api/v1/news?category=general&token={API_KEY}')
    print("News:", len(res.json()), "items. First:", res.json()[0] if res.json() else None)

if __name__ == '__main__':
    test_search()
    test_news()
