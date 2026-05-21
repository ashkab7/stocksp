import yfinance as yf
ticker = yf.Ticker("RELIANCE.NS")
info = ticker.fast_info
print("Fast Info:", list(info.keys()))
try:
    full_info = ticker.info
    print("Full Info keys:", list(full_info.keys()))
    print("BSE symbol?", full_info.get("symbol"))
except Exception as e:
    print("Full info failed:", e)
