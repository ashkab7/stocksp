import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import ChartModal from "../components/ChartModal";

export default function Dashboard() {

  const [walletBalance, setWalletBalance] = useState(0);
  const [initialBalance, setInitialBalance] = useState(0);
  const [updateBalanceAmount, setUpdateBalanceAmount] = useState("");
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [totalCost, setTotalCost] = useState(0);
  const [profitLoss, setProfitLoss] = useState(0);

  const [portfolio, setPortfolio] = useState([]);

  const [stocks, setStocks] = useState([]);
  const [searchSymbol, setSearchSymbol] = useState("");

  const [watchlist, setWatchlist] = useState([]);
  const [activeChart, setActiveChart] = useState(null);
  const [region, setRegion] = useState(localStorage.getItem('marketRegion') || 'US');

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

      setWalletBalance(
        response.data.wallet_balance || 0
      );
      
      const currentInitialBalance = response.data.initial_balance || response.data.wallet_balance || 0;
      setInitialBalance(currentInitialBalance);

      setPortfolio(
        response.data.holdings || []
      );

      let totalValue = 0;
      let totalCostBasis = 0;

      response.data.holdings?.forEach(
        (item) => {
          totalValue += item.quantity * (item.current_price || item.average_price);
          totalCostBasis += item.quantity * item.average_price;
        }
      );

      setPortfolioValue(totalValue);
      setTotalCost(totalCostBasis);
      
      const trueProfitLoss = (response.data.wallet_balance + totalValue) - currentInitialBalance;
      setProfitLoss(trueProfitLoss);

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
    const region = localStorage.getItem('marketRegion') || 'US';
    const defaultList = region === 'India' 
      ? [
          { symbol: "RELIANCE.NS", name: "Reliance Ind" },
          { symbol: "TCS.NS", name: "TCS Ltd" },
          { symbol: "INFY.NS", name: "Infosys Ltd" }
        ]
      : [
          { symbol: "AAPL", name: "Apple Inc" },
          { symbol: "TSLA", name: "Tesla Inc" },
          { symbol: "NVDA", name: "NVIDIA Corp" }
        ];
    try {
      const promises = defaultList.map(async (item) => {
        try {
          const response = await axios.get(`http://127.0.0.1:5000/stock/${item.symbol}`);
          if (response.data && response.data.c) {
            return {
              symbol: item.symbol,
              name: item.name,
              price: response.data.c,
              change: response.data.dp,
            };
          }
        } catch (error) {
          console.log("Error fetching", item.symbol, error);
        }
        return null;
      });
      const results = await Promise.all(promises);
      setStocks(results.filter(s => s !== null));
    } catch (err) {
      console.error("Failed to load default stocks", err);
    }
  };

  const fetchStockData = async (symbol, name = null) => {
    try {
      const response = await axios.get(`http://127.0.0.1:5000/stock/${symbol}`);
      if (response.data && response.data.c) {
        setStocks([
          {
            symbol: symbol.toUpperCase(),
            name: name || symbol.toUpperCase(),
            price: response.data.c,
            change: response.data.dp,
          },
        ]);

      } else {
        toast.error("Stock not found");
      }

    } catch (error) {

      console.log(error);

      toast.error("Stock not found");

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
      setWatchlist(res.data);
    } catch (e) {
      console.log("Watchlist fetch error");
    }
  };

  const toggleWatchlist = async (symbol) => {
    try {
      const token = localStorage.getItem("token");
      const isWatched = watchlist.includes(symbol);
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

  // =====================================
  // TRADE MODAL LOGIC
  // =====================================

  const [tradeModal, setTradeModal] = useState({ isOpen: false, type: "", stock: null });
  const [tradeQuantity, setTradeQuantity] = useState("1");

  const openTradeModal = (type, stock) => {
    setTradeModal({ isOpen: true, type, stock });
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
          price: stock.price,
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
    try {
      const res = await axios.get(`http://127.0.0.1:5000/stock/search/${searchSymbol}`);
      if (res.data && res.data.length > 0) {
        const displayResults = res.data.slice(0, 5); // top 5 results
        
        const topResult = displayResults[0];
        fetchStockData(topResult.symbol, topResult.description);
        setSearchResults(displayResults.slice(1)); // Next 4 results
      } else {
        toast.error("No matching companies found.");
      }
    } catch (e) {
      toast.error("Search failed.");
    }
  };

  // =====================================
  // LOGOUT
  // =====================================

  const handleLogout = () => {

    localStorage.clear();

    window.location.href = "/login";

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

  const profitLossPercentage = initialBalance > 0 ? (profitLoss / initialBalance) * 100 : 0;

  const filteredPortfolio = portfolio?.filter(item => region === 'India' ? item.symbol.includes('.') : !item.symbol.includes('.'));
  const filteredWatchlist = watchlist?.filter(sym => region === 'India' ? sym.includes('.') : !sym.includes('.'));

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
            <h2 className="text-4xl font-bold mb-4">₹{walletBalance.toFixed(2)}</h2>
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
            <p className="text-slate-400 text-lg mb-2">Portfolio Value</p>
            <h2 className="text-4xl font-bold">₹{portfolioValue.toFixed(2)}</h2>
          </div>

          <div className="bg-slate-800 rounded-3xl p-6">
            <p className="text-slate-400 text-lg mb-2">Profit / Loss</p>
            <h2 className={`text-4xl font-bold ${profitLoss >= 0 ? "text-green-400" : "text-red-400"}`}>
              {profitLoss >= 0 ? "+" : ""}₹{profitLoss.toFixed(2)}
            </h2>
            <p className={`text-xl mt-1 font-semibold ${profitLoss >= 0 ? "text-green-400" : "text-red-400"}`}>
              ({profitLoss >= 0 ? "+" : ""}{profitLossPercentage.toFixed(2)}%)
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* STOCKS */}
          <div className="bg-slate-800 rounded-3xl p-6">
            <h2 className="text-3xl font-bold mb-6">Live Market Stocks</h2>

            {/* SEARCH */}
            <div className="flex gap-3 mb-6">
              <input
                type="text"
                placeholder="Search stock..."
                value={searchSymbol}
                onChange={(e) => setSearchSymbol(e.target.value)}
                className="flex-1 bg-slate-700 rounded-2xl px-4 py-3 text-base outline-none"
              />
              <button onClick={handleSearch} className="bg-green-500 hover:bg-green-600 px-5 py-3 rounded-2xl font-bold text-base">Search</button>
            </div>

            {/* STOCK CARD */}
            <div className="space-y-4">
              {stocks.map((stock, index) => {
                const isIndian = stock.symbol.includes('.') || stock.symbol.includes('.NS') || stock.symbol.includes('.BO');
                const currencySign = isIndian ? "₹" : "$";
                const symbolFontSize = "text-lg md:text-xl font-bold";
                const priceFontSize = "text-lg md:text-xl font-bold";
                return (
                  <div key={index} className="bg-slate-700 rounded-2xl p-4 min-w-0">
                    <div className="flex justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className={`${symbolFontSize} flex items-center gap-1.5 truncate`}>
                          <span className="truncate">{stock.symbol}</span>
                          <button 
                            onClick={() => toggleWatchlist(stock.symbol)} 
                            className="text-base hover:scale-110 transition -mt-0.5 outline-none shrink-0"
                          >
                            {watchlist.includes(stock.symbol) ? "⭐" : "☆"}
                          </button>
                        </h3>
                        <p className="text-slate-400 mt-1 text-sm truncate">{stock.name}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`${priceFontSize}`}>{currencySign}{stock.price?.toFixed(2)}</p>
                        <p className={`text-xs md:text-sm mt-1 font-semibold ${stock.change >= 0 ? "text-green-400" : "text-red-400"}`}>
                          {stock.change?.toFixed(4)}%
                        </p>
                      </div>
                    </div>

                  {/* GRAPH */}
                  <div className="mt-4">
                    <button 
                      onClick={() => setActiveChart(stock.symbol)}
                      className="w-full bg-slate-800 border border-slate-600 hover:border-slate-500 hover:bg-slate-700 transition py-2 rounded-xl text-slate-300 font-semibold text-sm flex items-center justify-center gap-2"
                    >
                      <span>📊</span> View Chart
                    </button>
                  </div>

                  {/* BUTTONS */}
                  <div className="flex gap-3 mt-4">
                    <button onClick={() => openTradeModal("Buy", stock)} className="flex-1 bg-green-500 hover:bg-green-600 py-2 rounded-xl font-bold text-sm">Buy</button>
                    <button onClick={() => openTradeModal("Sell", stock)} className="flex-1 bg-red-500 hover:bg-red-600 py-2 rounded-xl font-bold text-sm">Sell</button>
                  </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* PORTFOLIO */}
          <div className="bg-slate-800 rounded-3xl p-6">
            <h2 className="text-3xl font-bold mb-6">Portfolio Holdings</h2>
            <div className="space-y-4">
              {filteredPortfolio?.length > 0 ? (
                filteredPortfolio.map((item, index) => (
                  <div key={index} className="bg-slate-700 rounded-2xl p-4 flex justify-between">
                    <div>
                      <h3 className="text-xl font-bold">{item.symbol}</h3>
                      <p className="text-slate-400 mt-2 text-sm">Avg: {item.symbol.includes('.') ? '₹' : '$'}{item.average_price}</p>
                      <p className="text-green-400 mt-1 text-sm">Live: {item.symbol.includes('.') ? '₹' : '$'}{item.current_price?.toFixed(2)}</p>
                    </div>
                    <div className="text-base font-bold">
                      {item.quantity} Shares
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-slate-400 text-lg">No {region === 'India' ? 'Indian' : 'US'} holdings yet</p>
              )}
            </div>
          </div>

          {/* WATCHLIST */}
          <div className="bg-slate-800 rounded-3xl p-6">
            <h2 className="text-3xl font-bold mb-6">My Watchlist</h2>
            <div className="space-y-4">
              {filteredWatchlist?.length > 0 ? (
                filteredWatchlist.map((sym, index) => {
                  const stockInfo = stocks.find(s => s.symbol === sym);
                  return (
                    <div key={index} className="bg-slate-700 rounded-2xl p-4 flex justify-between items-center">
                      <div>
                        <h3 className="text-xl font-bold">{sym}</h3>
                        <p className="text-slate-400 text-sm mt-1">{stockInfo ? stockInfo.name : ""}</p>
                      </div>
                      <div className="text-right flex gap-3 items-center">
                        {stockInfo && <p className="font-bold">{sym.includes('.') ? '₹' : '$'}{stockInfo.price?.toFixed(2)}</p>}
                        <button 
                          onClick={() => toggleWatchlist(sym)} 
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

      {/* TRADE MODAL */}
      {tradeModal.isOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-slate-800 p-8 rounded-3xl w-full max-w-md">
            <h2 className="text-3xl font-bold mb-2">
              {tradeModal.type} {tradeModal.stock.symbol}
            </h2>
            <p className="text-slate-400 mb-6">Current Price: {tradeModal.stock.symbol.includes('.') ? '₹' : '$'}{tradeModal.stock.price?.toFixed(2)}</p>
            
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