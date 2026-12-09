"""Builds the price data for Time Machine scenarios.

Prices are daily closes from Yahoo Finance. Yahoo's closes are adjusted for
later stock splits, so we multiply by every split ratio after the scenario's
start date: that shows prices as traders actually saw them at the start
(e.g. Apple in 1987 at ~$40, not $0.10). Results are cached on disk because
historical data never changes.
"""
import json
import os
import threading
from datetime import datetime, timedelta
from concurrent.futures import ThreadPoolExecutor

import yfinance as yf

from data.history_scenarios import SCENARIO_BY_ID

CACHE_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'cache')
_LOCKS = {}
_LOCKS_GUARD = threading.Lock()


def _lock_for(sid):
    with _LOCKS_GUARD:
        return _LOCKS.setdefault(sid, threading.Lock())


def _fetch_closes(symbol, start, end):
    """Return {YYYY-MM-DD: close} in start-of-scenario share terms, or {} if unavailable."""
    try:
        ticker = yf.Ticker(symbol)
        end_excl = (datetime.strptime(end, "%Y-%m-%d") + timedelta(days=1)).strftime("%Y-%m-%d")
        hist = ticker.history(start=start, end=end_excl, interval='1d', auto_adjust=False)
        if hist is None or hist.empty:
            return {}
        factor = 1.0
        try:
            start_d = datetime.strptime(start, "%Y-%m-%d").date()
            for when, ratio in ticker.splits.items():
                if ratio and when.date() > start_d:
                    factor *= float(ratio)
        except Exception:
            pass
        out = {}
        for when, row in hist.iterrows():
            close = row.get('Close')
            if close is None or close != close or close <= 0:
                continue
            out[when.strftime("%Y-%m-%d")] = round(float(close) * factor, 4)
        return out
    except Exception as e:
        print(f"History sim: could not load {symbol}: {e}")
        return {}


def scenario_prices(sid, refresh=False):
    scenario = SCENARIO_BY_ID.get(sid)
    if not scenario:
        return None
    os.makedirs(CACHE_DIR, exist_ok=True)
    path = os.path.join(CACHE_DIR, f"{sid}.json")

    with _lock_for(sid):
        if not refresh and os.path.exists(path):
            with open(path, encoding='utf-8') as f:
                return json.load(f)

        start, end = scenario['start'], scenario['end']
        symbols = [scenario['index']['symbol']] + [s for s, _ in scenario['stocks']]
        with ThreadPoolExecutor(max_workers=8) as pool:
            series = dict(zip(symbols, pool.map(lambda s: _fetch_closes(s, start, end), symbols)))

        index_series = series[scenario['index']['symbol']]
        if len(index_series) < 5:
            return {"error": "Could not download index data from Yahoo Finance. Check your internet connection and try again."}

        dates = sorted(index_series)
        stocks, missing = [], []
        for sym, name in scenario['stocks']:
            s = series.get(sym) or {}
            # Skip stocks with almost no data in the window (not listed yet or delisted).
            if sum(1 for d in dates if d in s) < max(5, len(dates) * 0.3):
                missing.append(sym)
                continue
            closes, last = [], None
            for d in dates:
                if d in s:
                    last = s[d]
                closes.append(last)  # forward-fill holidays; None before listing
            stocks.append({"symbol": sym, "name": name, "closes": closes})

        data = {
            "id": sid,
            "dates": dates,
            "index": {**scenario['index'], "closes": [index_series[d] for d in dates]},
            "stocks": stocks,
            "missing": missing,
        }
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(data, f)
        return data
