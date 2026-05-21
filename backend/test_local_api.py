import requests
try:
    res = requests.get('http://127.0.0.1:5000/stock/RELIANCE.NS')
    print("RELIANCE.NS response status:", res.status_code)
    print("RELIANCE.NS response body:", res.json())
except Exception as e:
    print("Error:", e)

try:
    res = requests.get('http://127.0.0.1:5000/stock/news?region=India')
    print("News response status:", res.status_code)
    print("News length:", len(res.json()))
except Exception as e:
    print("Error:", e)
