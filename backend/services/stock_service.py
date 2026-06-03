import requests
import yfinance as yf
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

API_KEY = 'd867n91r01qnvdehbu0gd867n91r01qnvdehbu10'


def get_stock_price(symbol):
    try:
        ticker = yf.Ticker(symbol)
        info = ticker.fast_info
        price = info.last_price
        prev = info.previous_close
        change = ((price - prev) / prev * 100) if prev else 0
        return {'c': price, 'dp': change}
    except Exception as e:
        return {'c': 0, 'dp': 0}


def get_stock_prices_batch(symbols):
    """Fetch prices for multiple symbols in parallel (used for one page at a time)."""
    if not symbols:
        return []
    results = []
    with ThreadPoolExecutor(max_workers=6) as executor:
        futures = {executor.submit(get_stock_price, sym): sym for sym in symbols}
        for future in as_completed(futures):
            sym = futures[future]
            try:
                data = future.result()
                price = data.get('c')
                if price and price > 0:
                    results.append({
                        'symbol': sym,
                        'c': price,
                        'dp': data.get('dp', 0),
                    })
            except Exception:
                pass
    return results

def search_stocks(query):
    try:
        url = f"https://query2.finance.yahoo.com/v1/finance/search?q={query}"
        headers = {'User-Agent': 'Mozilla/5.0'}
        response = requests.get(url, headers=headers)
        data = response.json()
        results = []
        for quote in data.get('quotes', []):
            results.append({
                "symbol": quote.get("symbol"),
                "description": quote.get("longname") or quote.get("shortname")
            })
        return results
    except Exception as e:
        print("Search error:", e)
        return []

def _format_bar_time(dt, interval):
    if interval in ("1d", "1wk", "1mo", "5d"):
        return dt.strftime("%Y-%m-%d")
    ts = dt.timestamp()
    return int(ts)


def get_stock_history(symbol, period="2y", interval="1d"):
    try:
        ticker = yf.Ticker(symbol)
        hist = ticker.history(period=period, interval=interval)
        if hist.empty:
            return []
        data = []
        for date, row in hist.iterrows():
            vol = row.get("Volume", 0)
            data.append({
                "time": _format_bar_time(date, interval),
                "open": round(float(row["Open"]), 4),
                "high": round(float(row["High"]), 4),
                "low": round(float(row["Low"]), 4),
                "close": round(float(row["Close"]), 4),
                "volume": int(vol) if vol == vol else 0,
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