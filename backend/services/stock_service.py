import requests
import yfinance as yf
import time

API_KEY = 'd867n91r01qnvdehbu0gd867n91r01qnvdehbu10'


def get_stock_price(symbol):
    # Fallback to yfinance for Indian stocks since Finnhub free tier blocks them
    if '.NS' in symbol or '.BO' in symbol:
        try:
            ticker = yf.Ticker(symbol)
            info = ticker.fast_info
            price = info.last_price
            prev = info.previous_close
            change = ((price - prev) / prev * 100) if prev else 0
            return {'c': price, 'dp': change}
        except Exception as e:
            return {'c': 0, 'dp': 0}

    # Use Finnhub for US stocks
    url = f'https://finnhub.io/api/v1/quote?symbol={symbol}&token={API_KEY}'
    response = requests.get(url)
    return response.json()

def search_stocks(query):
    try:
        url = f"https://query2.finance.yahoo.com/v1/finance/search?q={query}"
        headers = {'User-Agent': 'Mozilla/5.0'}
        response = requests.get(url, headers=headers)
        data = response.json()
        results = []
        for quote in data.get('quotes', []):
            if quote.get('quoteType') == 'EQUITY':
                results.append({
                    "symbol": quote.get("symbol"),
                    "description": quote.get("longname") or quote.get("shortname")
                })
        return results
    except Exception as e:
        print("Search error:", e)
        return []

def get_stock_history(symbol):
    try:
        ticker = yf.Ticker(symbol)
        hist = ticker.history(period="6mo")
        data = []
        for date, row in hist.iterrows():
            data.append({
                "time": date.strftime("%Y-%m-%d"),
                "open": float(row["Open"]),
                "high": float(row["High"]),
                "low": float(row["Low"]),
                "close": float(row["Close"]),
                "value": float(row["Close"])
            })
        return data
    except Exception as e:
        print("History error:", e)
        return []
def get_market_news(region="US"):
    if region == "India":
        try:
            # Fetch news related to the NIFTY 50 index and top companies to get a rich feed
            symbols = ['^NSEI', 'RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HDFCBANK.NS']
            formatted_news = []
            seen_urls = set()
            for sym in symbols:
                try:
                    ticker = yf.Ticker(sym)
                    yf_news = ticker.news
                    if not yf_news:
                        continue
                    for n in yf_news:
                        content = n.get('content', {})
                        url = content.get('clickThroughUrl', {}).get('url', '')
                        if not url or url in seen_urls:
                            continue
                        seen_urls.add(url)
                        
                        # Extract thumbnail resolution
                        image_url = ''
                        thumbnail = content.get('thumbnail', {})
                        if thumbnail and thumbnail.get('resolutions'):
                            image_url = thumbnail['resolutions'][0].get('url', '')
                            
                        formatted_news.append({
                            'headline': content.get('title', ''),
                            'summary': content.get('summary', ''),
                            'url': url,
                            'image': image_url,
                            'source': content.get('provider', {}).get('displayName', 'Yahoo Finance'),
                            'datetime': int(time.time()) - (len(formatted_news) * 3600)
                        })
                except Exception as ex:
                    print(f"Error fetching news for symbol {sym}: {ex}")
            return formatted_news
        except Exception as e:
            print(f"Error compiling news: {e}")
            return []
            
    url = f'https://finnhub.io/api/v1/news?category=general&token={API_KEY}'
    response = requests.get(url)
    return response.json()