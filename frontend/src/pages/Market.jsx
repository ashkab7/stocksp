import { useEffect, useState, useRef, useCallback } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import ChartModal from "../components/ChartModal";
import { US_TRENDING, INDIA_TRENDING } from "../data/trendingStocks";

const STOCKS_PER_PAGE = 6;

function catalogForRegion(region) {
  return region === "India" ? [...INDIA_TRENDING] : [...US_TRENDING];
}

export default function Market() {
  const [region, setRegion] = useState(
    () => localStorage.getItem("marketRegion") || "US"
  );
  const [catalog, setCatalog] = useState(() => catalogForRegion("US"));
  const [priceMap, setPriceMap] = useState({});
  const [searchSymbol, setSearchSymbol] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [isLoadingPrices, setIsLoadingPrices] = useState(false);

  const [watchlist, setWatchlist] = useState([]);
  const [activeChart, setActiveChart] = useState(null);
  const [marketNews, setMarketNews] = useState([]);
  const [tradeModal, setTradeModal] = useState({ isOpen: false, type: "", stock: null });
  const [tradeQuantity, setTradeQuantity] = useState("");

  const newsContainerRef = useRef(null);
  const fetchGenRef = useRef(0);

  const scrollNews = (direction) => {
    if (newsContainerRef.current) {
      const cardWidth = 340;
      const offset = direction === "left" ? -cardWidth * 2 : cardWidth * 2;
      newsContainerRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  const fetchPagePrices = useCallback(async (items, generation) => {
    if (!items.length) return;
    setIsLoadingPrices(true);
    try {
      const res = await axios.post("http://127.0.0.1:5000/stock/batch", {
        symbols: items.map((i) => i.symbol),
      });
      if (generation !== fetchGenRef.current) return;
      const next = {};
      res.data?.forEach((row) => {
        next[row.symbol] = { c: row.c, dp: row.dp };
      });
      setPriceMap((prev) => ({ ...prev, ...next }));
    } catch {
      if (generation === fetchGenRef.current) {
        toast.error("Failed to load prices for this page");
      }
    } finally {
      if (generation === fetchGenRef.current) {
        setIsLoadingPrices(false);
      }
    }
  }, []);

  const fetchWatchlist = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://127.0.0.1:5000/watchlist", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setWatchlist(res.data || []);
    } catch {
      console.log("Watchlist fetch error");
    }
  };

  const fetchNews = useCallback(async (newsRegion) => {
    try {
      const res = await axios.get(
        `http://127.0.0.1:5000/stock/news?region=${newsRegion}`
      );
      setMarketNews(res.data?.length > 0 ? res.data : []);
    } catch {
      console.log("Failed to fetch news");
    }
  }, []);

  const switchRegion = useCallback((newRegion) => {
    fetchGenRef.current += 1;
    setRegion(newRegion);
    setCatalog(catalogForRegion(newRegion));
    setSearchSymbol("");
    setIsSearchMode(false);
    setCurrentPage(1);
    setPriceMap({});
    fetchNews(newRegion);
  }, [fetchNews]);

  const toggleWatchlist = async (symbol) => {
    try {
      const token = localStorage.getItem("token");
      const isWatched = watchlist.includes(symbol);
      const endpoint = isWatched ? "remove" : "add";
      await axios.post(
        `http://127.0.0.1:5000/watchlist/${endpoint}`,
        { symbol },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchWatchlist();
      toast.success(isWatched ? "Removed from watchlist" : "Added to watchlist");
    } catch {
      toast.error("Failed to update watchlist");
    }
  };

  const handleSearch = async () => {
    if (!searchSymbol.trim()) return;
    setCurrentPage(1);
    setIsSearchMode(true);
    setPriceMap({});
    fetchGenRef.current += 1;
    try {
      const res = await axios.get(
        `http://127.0.0.1:5000/stock/search/${searchSymbol}`
      );
      if (res.data?.length > 0) {
        setCatalog(
          res.data.map((r) => ({
            symbol: r.symbol,
            name: r.description || r.symbol,
          }))
        );
      } else {
        toast.error("No matching companies found.");
        setIsSearchMode(false);
        setCatalog(catalogForRegion(region));
      }
    } catch {
      toast.error("Search failed.");
      setIsSearchMode(false);
      setCatalog(catalogForRegion(region));
    }
  };

  const resetBrowse = () => {
    fetchGenRef.current += 1;
    setSearchSymbol("");
    setIsSearchMode(false);
    setCurrentPage(1);
    setPriceMap({});
    setCatalog(catalogForRegion(region));
  };

  useEffect(() => {
    fetchWatchlist();
    const handleRegionChange = () => {
      const newRegion = localStorage.getItem("marketRegion") || "US";
      switchRegion(newRegion);
    };
    window.addEventListener("regionChange", handleRegionChange);
    return () => window.removeEventListener("regionChange", handleRegionChange);
  }, [switchRegion]);

  useEffect(() => {
    fetchNews(region);
  }, [region, fetchNews]);

  const totalPages = Math.max(1, Math.ceil(catalog.length / STOCKS_PER_PAGE));
  const pageItems = catalog.slice(
    (currentPage - 1) * STOCKS_PER_PAGE,
    currentPage * STOCKS_PER_PAGE
  );

  useEffect(() => {
    const generation = fetchGenRef.current;
    const missing = pageItems.filter((item) => priceMap[item.symbol] == null);
    if (missing.length > 0) {
      fetchPagePrices(missing, generation);
    } else {
      setIsLoadingPrices(false);
    }
  }, [currentPage, catalog, fetchPagePrices]);

  const openTradeModal = (stock, type) => {
    const isBuy = String(type).toLowerCase() === "buy";
    const prices = priceMap[stock.symbol];
    if (!prices?.c) {
      toast.error("Price not loaded yet — wait a moment");
      return;
    }
    setTradeModal({
      isOpen: true,
      type: isBuy ? "Buy" : "Sell",
      stock: { ...stock, c: prices.c, dp: prices.dp },
    });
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
      closeTradeModal();
    } catch (error) {
      toast.error(`${type} failed: ` + (error.response?.data?.message || ""));
    }
  };

  const currencySign = region === "India" ? "₹" : "$";

  return (
    <div className="min-h-screen bg-[#020617] text-white pb-20">
      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-10">
        <h1 className="text-5xl font-bold text-green-400 mb-4">Stock Market</h1>
        <p className="text-slate-400 text-xl mb-4">
          Browse {region} stocks.
        </p>
        <p className="text-slate-500 text-sm mb-10">
          {catalog.length} symbols · Page {currentPage} of {totalPages}
          {isLoadingPrices ? " · Updating prices…" : ""}
        </p>

        <div className="flex max-w-2xl gap-4 mb-12">
          <input
            type="text"
            placeholder={
              region === "India"
                ? "Search (e.g., RELIANCE, TCS)"
                : "Search (e.g., AAPL, MSFT)"
            }
            value={searchSymbol}
            onChange={(e) => setSearchSymbol(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="flex-1 bg-slate-800 border border-slate-700 rounded-2xl px-6 py-4 text-xl outline-none focus:border-green-500 transition"
          />
          <button
            onClick={handleSearch}
            className="bg-green-500 hover:bg-green-600 px-8 py-4 rounded-2xl font-bold text-xl transition shadow-lg shadow-green-500/20"
          >
            Search
          </button>
          {isSearchMode && (
            <button
              onClick={resetBrowse}
              className="bg-slate-700 hover:bg-slate-600 px-6 py-4 rounded-2xl font-bold transition"
            >
              Browse
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {pageItems.map((stock) => {
            const prices = priceMap[stock.symbol];
            const isIndian = stock.symbol.includes(".");
            const sign = isIndian ? "₹" : "$";
            return (
              <div
                key={stock.symbol}
                className="bg-slate-800 border border-slate-700 rounded-3xl p-6 flex flex-col justify-between hover:border-slate-500 transition min-w-0"
              >
                <div className="flex justify-between items-start mb-6 gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xl md:text-2xl font-bold mb-1 flex items-center gap-1.5 truncate">
                      <span className="truncate">{stock.symbol}</span>
                      <button
                        onClick={() => toggleWatchlist(stock.symbol)}
                        className="text-xl hover:scale-110 transition outline-none shrink-0"
                        title="Add to Watchlist"
                      >
                        {watchlist.includes(stock.symbol) ? "⭐" : "☆"}
                      </button>
                    </h3>
                    <p className="text-slate-400 text-sm truncate">{stock.name}</p>
                  </div>
                  <div className="text-right shrink-0">
                    {prices ? (
                      <>
                        <p className="text-xl md:text-2xl font-bold mb-1">
                          {sign}
                          {prices.c.toFixed(2)}
                        </p>
                        <p
                          className={`text-sm font-semibold ${prices.dp >= 0 ? "text-green-400" : "text-red-400"}`}
                        >
                          {prices.dp >= 0 ? "▲" : "▼"} {Math.abs(prices.dp).toFixed(2)}%
                        </p>
                      </>
                    ) : (
                      <p className="text-slate-500 text-sm animate-pulse">Loading…</p>
                    )}
                  </div>
                </div>

                <div className="flex gap-3 mt-auto">
                  <button
                    onClick={() => openTradeModal(stock, "buy")}
                    disabled={!prices}
                    className="flex-1 bg-green-500/10 text-green-400 hover:bg-green-500 hover:text-slate-900 border border-green-500/50 disabled:opacity-40 transition py-3 rounded-2xl font-bold text-lg"
                  >
                    Buy
                  </button>
                  <button
                    onClick={() => openTradeModal(stock, "sell")}
                    disabled={!prices}
                    className="flex-1 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-slate-900 border border-red-500/50 disabled:opacity-40 transition py-3 rounded-2xl font-bold text-lg"
                  >
                    Sell
                  </button>
                </div>

                <button
                  onClick={() => setActiveChart(stock.symbol)}
                  className="mt-3 w-full bg-slate-700/50 hover:bg-slate-600 text-slate-300 py-3 rounded-2xl transition font-bold text-lg flex items-center justify-center gap-2"
                >
                  <span>📊</span> View Chart
                </button>
              </div>
            );
          })}
        </div>

        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-6 mt-12">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 px-6 py-3 rounded-full font-bold transition"
            >
              ← Previous
            </button>
            <span className="text-slate-400 font-bold text-lg">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 px-6 py-3 rounded-full font-bold transition"
            >
              Next →
            </button>
          </div>
        )}

        <div className="mt-16">
          <div className="flex justify-between items-end mb-8">
            <div>
              <h2 className="text-4xl font-bold text-white mb-2">Live Market News</h2>
              <p className="text-slate-400 text-lg">{region} market headlines</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => scrollNews("left")}
                className="bg-slate-800 hover:bg-slate-700 w-12 h-12 rounded-full flex items-center justify-center text-2xl transition border border-slate-700 hover:border-green-500"
              >
                ←
              </button>
              <button
                onClick={() => scrollNews("right")}
                className="bg-slate-800 hover:bg-slate-700 w-12 h-12 rounded-full flex items-center justify-center text-2xl transition border border-slate-700 hover:border-green-500"
              >
                →
              </button>
            </div>
          </div>

          <div
            ref={newsContainerRef}
            className="flex gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-6"
            style={{ scrollBehavior: "smooth" }}
          >
            {marketNews.map((news, i) => (
              <a
                key={i}
                href={news.url}
                target="_blank"
                rel="noreferrer"
                className="snap-start shrink-0 w-[290px] md:w-[320px] bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden hover:border-slate-500 transition group flex flex-col shadow-lg h-[380px]"
              >
                {news.image ? (
                  <div className="w-full h-36 overflow-hidden shrink-0">
                    <img
                      src={news.image}
                      alt="news"
                      className="w-full h-full object-cover group-hover:scale-110 transition duration-500"
                    />
                  </div>
                ) : (
                  <div className="w-full h-36 bg-slate-700 shrink-0 flex items-center justify-center">
                    <span className="text-slate-500 text-4xl">📰</span>
                  </div>
                )}
                <div className="p-5 flex flex-col h-full justify-between">
                  <div>
                    <h3 className="text-base font-bold mb-2 group-hover:text-green-400 transition leading-snug line-clamp-3">
                      {news.headline}
                    </h3>
                    <p className="text-slate-400 text-xs line-clamp-3 mb-4">{news.summary}</p>
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-auto pt-4 border-t border-slate-700">
                    <span className="truncate max-w-[60%]">{news.source}</span>
                    <span>{new Date(news.datetime * 1000).toLocaleDateString()}</span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>

      {tradeModal.isOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-slate-800 border border-slate-700 p-8 rounded-3xl w-full max-w-md shadow-2xl">
            <h2 className="text-3xl font-bold mb-2">
              {tradeModal.type} {tradeModal.stock.symbol}
            </h2>
            <p className="text-slate-400 mb-8">
              Current Price: {tradeModal.stock.symbol.includes(".") ? "₹" : "$"}
              {tradeModal.stock.c?.toFixed(2)}
            </p>
            <label className="block text-slate-300 mb-2 font-semibold">Quantity</label>
            <input
              type="number"
              min="1"
              value={tradeQuantity}
              onChange={(e) => setTradeQuantity(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-5 py-4 outline-none focus:border-green-400 mb-8 text-xl"
            />
            <div className="flex gap-4">
              <button
                onClick={executeTrade}
                className={`flex-1 py-4 rounded-xl font-bold text-xl ${tradeModal.type === "Buy" ? "bg-green-500 hover:bg-green-600" : "bg-red-500 hover:bg-red-600"} transition`}
              >
                Confirm {tradeModal.type}
              </button>
              <button
                onClick={closeTradeModal}
                className="flex-1 bg-slate-700 hover:bg-slate-600 py-4 rounded-xl font-bold text-xl transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {activeChart && (
        <ChartModal symbol={activeChart} onClose={() => setActiveChart(null)} />
      )}
    </div>
  );
}
