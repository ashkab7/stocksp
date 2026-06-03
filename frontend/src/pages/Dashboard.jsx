import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import ChartModal from "../components/ChartModal";
import {
  filterByRegion,
  totalAccountStats,
  holdingStats,
  currencyForRegion,
} from "../utils/portfolio";
import { US_TRENDING, INDIA_TRENDING } from "../data/trendingStocks";

const DASHBOARD_STOCK_COUNT = 5;

export default function Dashboard() {

  const [walletBalance, setWalletBalance] = useState(0);
  const [initialBalance, setInitialBalance] = useState(0);
  const [updateBalanceAmount, setUpdateBalanceAmount] = useState("");
  const [portfolio, setPortfolio] = useState([]);

  const [stocks, setStocks] = useState([]);
  const [searchSymbol, setSearchSymbol] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const [watchlist, setWatchlist] = useState([]);
  const [activeChart, setActiveChart] = useState(null);
  const [region, setRegion] = useState(localStorage.getItem('marketRegion') || 'US');
  const [tradeModal, setTradeModal] = useState({ isOpen: false, type: "", stock: null });
  const [tradeQuantity, setTradeQuantity] = useState("1");

  const username =
    localStorage.getItem("username") || "Trader";

  // =====================================
  // FETCH PORTFOLIO
  // =====================================

  const fetchPortfolio = async () => {

    try {

      const token = localStorage.getItem("token");

      const response = await axios.get(
        "http://127.0.0.1:5000/stock/portfolio",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setWalletBalance(response.data.wallet_balance || 0);
      setInitialBalance(
        response.data.initial_balance || response.data.wallet_balance || 0
      );
      setPortfolio(response.data.holdings || []);

    } catch (error) {

      console.log(error);

      toast.error("Failed to load portfolio");

    }

  };

  // =====================================
  // UPDATE WALLET
  // =====================================
  const handleUpdateBalance = async (type) => {
    if (!updateBalanceAmount) return;
    const amount = type === "add" ? parseFloat(updateBalanceAmount) : -parseFloat(updateBalanceAmount);
    
    try {
      const token = localStorage.getItem("token");
      await axios.post(
        "http://127.0.0.1:5000/update-balance",
        { amount },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Balance updated");
      setUpdateBalanceAmount("");
      fetchPortfolio();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update balance");
    }
  };

  // =====================================
  // FETCH STOCK DATA
  // =====================================

  const fetchDefaultStocks = async () => {
    setIsLoading(true);
    setCurrentPage(1);
    const region = localStorage.getItem("marketRegion") || "US";
    const defaultList = (region === "India" ? INDIA_TRENDING : US_TRENDING).slice(
      0,
      DASHBOARD_STOCK_COUNT
    );
    try {
      let priceBySymbol = {};
      try {
        const res = await axios.post("http://127.0.0.1:5000/stock/batch", {
          symbols: defaultList.map((i) => i.symbol),
        });
        res.data?.forEach((row) => {
          priceBySymbol[row.symbol] = row;
        });
      } catch {
        const fallback = await Promise.all(
          defaultList.map(async (item) => {
            try {
              const r = await axios.get(`http://127.0.0.1:5000/stock/${item.symbol}`);
              if (r.data?.c) return { symbol: item.symbol, ...r.data };
            } catch {
              return null;
            }
            return null;
          })
        );
        fallback.filter(Boolean).forEach((row) => {
          priceBySymbol[row.symbol] = row;
        });
      }
      const results = defaultList.map((item) => {
        const p = priceBySymbol[item.symbol];
        if (!p?.c) {
          return { symbol: item.symbol, name: item.name, c: null, dp: 0 };
        }
        return {
          symbol: item.symbol,
          name: item.name,
          c: Number(p.c),
          dp: Number(p.dp) || 0,
        };
      });
      setStocks(results);
    } catch (err) {
      console.error("Failed to load default stocks", err);
      setStocks(defaultList.map((item) => ({ ...item, c: null, dp: 0 })));
    } finally {
      setIsLoading(false);
    }
  };

  // =====================================
  // WATCHLIST LOGIC
  // =====================================

  const fetchWatchlist = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://127.0.0.1:5000/watchlist", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setWatchlist(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.log("Watchlist fetch error");
      setWatchlist([]);
    }
  };

  const toggleWatchlist = async (symbol) => {
    try {
      const token = localStorage.getItem("token");
      const isWatched = (watchlist || []).includes(symbol);
      const endpoint = isWatched ? "remove" : "add";
      await axios.post(`http://127.0.0.1:5000/watchlist/${endpoint}`, { symbol }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchWatchlist();
      toast.success(isWatched ? "Removed from watchlist" : "Added to watchlist");
    } catch (e) {
      toast.error("Failed to update watchlist");
    }
  };

  const openTradeModal = (stock, type) => {
    if (stock.c == null) {
      toast.error("Price not loaded yet");
      return;
    }
    const isBuy = String(type).toLowerCase() === "buy";
    setTradeModal({ isOpen: true, type: isBuy ? "Buy" : "Sell", stock });
    setTradeQuantity("1");
  };

  const closeTradeModal = () => {
    setTradeModal({ isOpen: false, type: "", stock: null });
    setTradeQuantity("");
  };

  const executeTrade = async () => {
    if (!tradeQuantity || parseInt(tradeQuantity) <= 0) return;
    const { type, stock } = tradeModal;
    const endpoint = type === "Buy" ? "buy" : "sell";
    
    try {
      const token = localStorage.getItem("token");
      await axios.post(
        `http://127.0.0.1:5000/trade/${endpoint}`,
        {
          stock_symbol: stock.symbol,
          quantity: parseInt(tradeQuantity),
          price: stock.c,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`${stock.symbol} ${type.toLowerCase()} successful`);
      fetchPortfolio();
      closeTradeModal();
    } catch (error) {
      toast.error(`${type} failed: ` + (error.response?.data?.message || ""));
    }
  };

  // =====================================
  // SEARCH STOCK
  // =====================================

  const handleSearch = async () => {
    if (!searchSymbol.trim()) return;
    setIsLoading(true);
    try {
      const res = await axios.get(`http://127.0.0.1:5000/stock/search/${searchSymbol}`);
      if (res.data && res.data.length > 0) {
        const fetchedStocks = await Promise.all(
          res.data.map(async (resItem) => {
            try {
              const response = await axios.get(`http://127.0.0.1:5000/stock/${resItem.symbol}`);
              if (!response.data?.c) return null;
              return {
                symbol: resItem.symbol,
                name: resItem.description,
                c: response.data.c,
                dp: response.data.dp,
              };
            } catch (err) {
              return null;
            }
          })
        );
        
        setStocks(fetchedStocks.filter(s => s !== null));
        setCurrentPage(1);
      } else {
        toast.error("No matching companies found.");
      }
    } catch (e) {
      toast.error("Search failed.");
    } finally {
      setIsLoading(false);
    }
  };

  // =====================================
  // INITIAL LOAD
  // =====================================

  useEffect(() => {
    fetchPortfolio();
    fetchDefaultStocks();
    fetchWatchlist();

    const handleRegionChange = () => {
      setRegion(localStorage.getItem('marketRegion') || 'US');
      fetchDefaultStocks();
    };
    window.addEventListener('regionChange', handleRegionChange);
    return () => window.removeEventListener('regionChange', handleRegionChange);
  }, []);

  useEffect(() => {
    if (searchSymbol.trim() === "") {
      fetchDefaultStocks();
    }
  }, [searchSymbol]);

  const filteredPortfolio = filterByRegion(portfolio, region);
  const filteredWatchlist = (watchlist || []).filter((sym) => {
    const s = typeof sym === "string" ? sym : sym?.symbol || "";
    return region === "India" ? s.includes(".") : !s.includes(".");
  });
  const { portfolioValue, profitLoss, profitLossPercent } = totalAccountStats(
    walletBalance,
    filteredPortfolio,
    initialBalance
  );
  const currencySign = currencyForRegion(region);

  return (

    <div className="min-h-screen bg-[#020617] text-white">

      <Navbar />

      {/* PAGE CONTENT */}

      <div className="p-10">

        {/* HEADING */}

        <div className="mb-12">

          <h1 className="text-6xl font-bold text-green-400">
            Welcome, {username}
          </h1>

          <p className="text-slate-400 text-2xl mt-4">
            Manage your virtual trading portfolio
          </p>

        </div>

        {/* STATS */}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">

          <div className="bg-slate-800 rounded-3xl p-6">
            <p className="text-slate-400 text-lg mb-2">Wallet Balance</p>
            <h2 className="text-4xl font-bold mb-4">{currencySign}{walletBalance.toFixed(2)}</h2>
            <div className="flex gap-2">
              <input 
                type="number" 
                placeholder="Amt" 
                value={updateBalanceAmount}
                onChange={(e) => setUpdateBalanceAmount(e.target.value)}
                className="bg-slate-700 rounded-xl px-3 py-2 w-20 text-sm outline-none" 
              />
              <button onClick={() => handleUpdateBalance("add")} className="bg-green-500 hover:bg-green-600 px-3 rounded-xl text-sm font-bold">+</button>
              <button onClick={() => handleUpdateBalance("sub")} className="bg-red-500 hover:bg-red-600 px-3 rounded-xl text-sm font-bold">-</button>
            </div>
          </div>

          <div className="bg-slate-800 rounded-3xl p-6">
            <p className="text-slate-400 text-lg mb-2">Portfolio Value ({region})</p>
            <h2 className="text-4xl font-bold">{currencySign}{portfolioValue.toFixed(2)}</h2>
          </div>

          <div className="bg-slate-800 rounded-3xl p-6">
            <p className="text-slate-400 text-lg mb-2">Total Profit / Loss ({region})</p>
            <h2 className={`text-4xl font-bold ${profitLoss >= 0 ? "text-green-400" : "text-red-400"}`}>
              {profitLoss >= 0 ? "+" : ""}{currencySign}{profitLoss.toFixed(2)}
            </h2>
            <p className={`text-xl mt-1 font-semibold ${profitLoss >= 0 ? "text-green-400" : "text-red-400"}`}>
              ({profitLoss >= 0 ? "+" : ""}{profitLossPercent.toFixed(2)}%)
            </p>
          </div>

          <div className="bg-slate-800 rounded-3xl p-8">

            <p className="text-slate-400 text-xl mb-4">
              Market Status
            </p>

            <h2 className="text-5xl font-bold text-green-400">
              Active
            </h2>

          </div>

        </div>

        {/* MAIN GRID */}
        <div className="space-y-6">

          {/* STOCKS */}
          <div className="bg-slate-800 rounded-2xl p-5">
            <h2 className="text-xl font-bold mb-4">Live Market Stocks</h2>

            {/* SEARCH */}
            <div className="flex gap-3 mb-4">
              <input 
                type="text" 
                placeholder="Search stocks (e.g., AAPL)" 
                value={searchSymbol}
                onChange={(e) => setSearchSymbol(e.target.value)}
                className="flex-1 bg-slate-700 border border-slate-600 rounded-xl px-3 py-2 outline-none focus:border-green-500 transition text-sm"
              />
              <button onClick={handleSearch} className="bg-green-500 hover:bg-green-600 px-4 rounded-xl font-bold text-sm">
                Search
              </button>
            </div>

            {/* STOCK CARD */}
            {isLoading ? (
              <p className="text-slate-400 text-2xl">Loading market data...</p>
            ) : (
              <div className="space-y-4">
                {stocks.slice((currentPage - 1) * DASHBOARD_STOCK_COUNT, currentPage * DASHBOARD_STOCK_COUNT).map((stock, index) => {
                  const isIndian = stock.symbol.includes('.');
                  const currencySign = isIndian ? "₹" : "$";
                  return (
                    <div key={index} className="bg-slate-700 border border-slate-600 rounded-xl p-3 flex justify-between items-center gap-3 hover:border-slate-500 transition min-w-0">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base font-bold flex items-center gap-1 truncate">
                          <span className="truncate">{stock.symbol}</span>
                          <button 
                            onClick={() => toggleWatchlist(stock.symbol)} 
                            className="text-sm hover:scale-110 transition outline-none shrink-0"
                          >
                            {watchlist.includes(stock.symbol) ? "⭐" : "☆"}
                          </button>
                        </h3>
                        <p className="text-slate-400 text-xs truncate">{stock.name}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-base font-bold">
                          {stock.c != null ? `${currencySign}${Number(stock.c).toFixed(2)}` : "—"}
                        </p>
                        <p className={`text-xs font-semibold ${(stock.dp ?? 0) >= 0 ? "text-green-400" : "text-red-400"}`}>
                          {(stock.dp ?? 0) >= 0 ? "▲" : "▼"} {Math.abs(stock.dp ?? 0).toFixed(2)}%
                        </p>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button onClick={() => setActiveChart(stock.symbol)} className="bg-slate-800 hover:bg-slate-600 px-2 py-1 rounded-lg text-xs" title="Chart">📊</button>
                        <button onClick={() => openTradeModal(stock, 'Buy')} className="bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-slate-900 px-2 py-1 rounded-lg text-xs font-bold">Buy</button>
                        <button onClick={() => openTradeModal(stock, 'Sell')} className="bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-slate-900 px-2 py-1 rounded-lg text-xs font-bold">Sell</button>
                      </div>
                    </div>
                  );
                })}

                {/* PAGINATION BUTTONS */}
                {Math.ceil(stocks.length / DASHBOARD_STOCK_COUNT) > 1 && (
                  <div className="flex justify-center items-center gap-6 mt-8">
                    <button 
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 px-4 py-2 rounded-full font-bold transition"
                    >
                      ← Prev
                    </button>
                    <span className="text-slate-400 font-bold">Page {currentPage} of {Math.ceil(stocks.length / DASHBOARD_STOCK_COUNT)}</span>
                    <button 
                      onClick={() => setCurrentPage(p => Math.min(Math.ceil(stocks.length / DASHBOARD_STOCK_COUNT), p + 1))}
                      disabled={currentPage === Math.ceil(stocks.length / DASHBOARD_STOCK_COUNT)}
                      className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 px-4 py-2 rounded-full font-bold transition"
                    >
                      Next →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* PORTFOLIO + WATCHLIST side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="bg-slate-800 rounded-2xl p-5">
            <h2 className="text-xl font-bold mb-4">Portfolio Holdings</h2>
            <div className="space-y-4">
              {filteredPortfolio?.length > 0 ? (
                filteredPortfolio.map((item, index) => {
                  const { price, totalValue, profitLoss: pl, profitLossPercent: plPct } = holdingStats(item);
                  const isProfit = pl >= 0;
                  return (
                  <div key={index} className="bg-slate-700 rounded-2xl p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-lg font-bold">{item.symbol}</h3>
                      <span className="text-sm text-slate-400">{item.quantity} shares</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <p className="text-slate-500">Avg Cost</p>
                        <p>{currencySign}{Number(item.average_price || 0).toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Current Price</p>
                        <p>{currencySign}{Number(price || 0).toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Total Value</p>
                        <p className="font-semibold">{currencySign}{Number(totalValue || 0).toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Total P/L</p>
                        <p className={`font-semibold ${isProfit ? "text-green-400" : "text-red-400"}`}>
                          {isProfit ? "+" : ""}{currencySign}{Number(pl || 0).toFixed(2)} ({isProfit ? "+" : ""}{Number(plPct || 0).toFixed(2)}%)
                        </p>
                      </div>
                    </div>
                  </div>
                  );
                })
              ) : (
                <p className="text-slate-400 text-lg">No {region === 'India' ? 'Indian' : 'US'} holdings yet</p>
              )}
            </div>
          </div>

          <div className="bg-slate-800 rounded-2xl p-5">
            <h2 className="text-xl font-bold mb-4">My Watchlist</h2>
            <div className="space-y-4">
              {filteredWatchlist?.length > 0 ? (
                filteredWatchlist.map((sym, index) => {
                  const symStr = typeof sym === "string" ? sym : sym?.symbol || "";
                  const stockInfo = stocks.find((s) => s.symbol === symStr);
                  const sign = symStr.includes(".") ? "₹" : "$";
                  return (
                    <div key={symStr || index} className="bg-slate-700 rounded-2xl p-4 flex justify-between items-center">
                      <div>
                        <h3 className="text-xl font-bold">{symStr}</h3>
                        <p className="text-slate-400 text-sm mt-1">{stockInfo ? stockInfo.name : ""}</p>
                      </div>
                      <div className="text-right flex gap-3 items-center">
                        {stockInfo?.c != null && (
                          <p className="font-bold">{sign}{Number(stockInfo.c).toFixed(2)}</p>
                        )}
                        <button 
                          onClick={() => toggleWatchlist(symStr)} 
                          className="text-slate-400 hover:text-red-400 transition ml-2 text-xl"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-slate-400 text-lg">No favorite {region === 'India' ? 'Indian' : 'US'} stocks yet.</p>
              )}
            </div>
          </div>
          </div>

        </div>

      </div>

      {/* TRADE MODAL */}
      {tradeModal.isOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-slate-800 p-8 rounded-3xl w-full max-w-md">
            <h2 className="text-3xl font-bold mb-2">
              {tradeModal.type} {tradeModal.stock.symbol}
            </h2>
            <p className="text-slate-400 mb-6">Current Price: {tradeModal.stock.symbol.includes('.') ? '₹' : '$'}{tradeModal.stock.c?.toFixed(2)}</p>
            
            <label className="block text-slate-300 mb-2">Quantity</label>
            <input
              type="number"
              min="1"
              value={tradeQuantity}
              onChange={(e) => setTradeQuantity(e.target.value)}
              className="w-full bg-slate-700 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-green-400 mb-6"
            />
            
            <div className="flex gap-4">
              <button 
                onClick={executeTrade} 
                className={`flex-1 py-3 rounded-xl font-bold text-lg ${tradeModal.type === "Buy" ? "bg-green-500 hover:bg-green-600" : "bg-red-500 hover:bg-red-600"}`}
              >
                Confirm {tradeModal.type}
              </button>
              <button 
                onClick={closeTradeModal} 
                className="flex-1 bg-slate-600 hover:bg-slate-500 py-3 rounded-xl font-bold text-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHART MODAL */}
      {activeChart && (
        <ChartModal 
          symbol={activeChart} 
          onClose={() => setActiveChart(null)} 
        />
      )}

    </div>

  );
}