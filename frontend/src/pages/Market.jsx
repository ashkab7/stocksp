import { useEffect, useState, useRef } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import ChartModal from "../components/ChartModal";

export default function Market() {
  const [stocks, setStocks] = useState([]);
  const [searchSymbol, setSearchSymbol] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  // Watchlist, Search, & Chart State
  const [watchlist, setWatchlist] = useState([]);
  const [activeChart, setActiveChart] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [marketNews, setMarketNews] = useState([]);
  const [tradeModal, setTradeModal] = useState({ isOpen: false, type: "", stock: null });
  const [tradeQuantity, setTradeQuantity] = useState("");

  // News Carousel Ref
  const newsContainerRef = useRef(null);

  const scrollNews = (direction) => {
    if (newsContainerRef.current) {
      const cardWidth = 340; // Card width + gap
      const offset = direction === 'left' ? -cardWidth * 2 : cardWidth * 2;
      newsContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  const fetchTrendingStocks = async () => {
    setIsLoading(true);
    setCurrentPage(1);
    const region = localStorage.getItem('marketRegion') || 'US';
    const trending = region === 'India'
      ? [
          { symbol: "RELIANCE.NS", name: "Reliance Ind" },
          { symbol: "TCS.NS", name: "TCS Ltd" },
          { symbol: "INFY.NS", name: "Infosys Ltd" },
          { symbol: "HDFCBANK.NS", name: "HDFC Bank" },
          { symbol: "ICICIBANK.NS", name: "ICICI Bank" },
          { symbol: "SBIN.NS", name: "State Bank of India" },
          { symbol: "BHARTIARTL.NS", name: "Bharti Airtel" },
          { symbol: "ITC.NS", name: "ITC Ltd" },
          { symbol: "LARSEN.NS", name: "Larsen & Toubro" }
        ]
      : [
          { symbol: "AAPL", name: "Apple Inc" },
          { symbol: "TSLA", name: "Tesla Inc" },
          { symbol: "NVDA", name: "NVIDIA Corp" },
          { symbol: "MSFT", name: "Microsoft Corp" },
          { symbol: "GOOGL", name: "Alphabet Inc" },
          { symbol: "AMZN", name: "Amazon.com Inc" },
          { symbol: "META", name: "Meta Platforms Inc" },
          { symbol: "NFLX", name: "Netflix Inc" },
          { symbol: "AMD", name: "Advanced Micro Devices" }
        ];
    try {
      const promises = trending.map(async (item) => {
        try {
          const response = await axios.get(`http://127.0.0.1:5000/stock/${item.symbol}`);
          if (response.data && response.data.c) {
            return {
              symbol: item.symbol,
              name: item.name,
              c: response.data.c,
              dp: response.data.dp,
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
      console.error("Failed to load trending stocks", err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStockData = async (symbol, name = null) => {
    setIsLoading(true);
    setCurrentPage(1);
    try {
      const response = await axios.get(`http://127.0.0.1:5000/stock/${symbol}`);
      if (response.data && response.data.c) {
        setStocks([
          {
            symbol: symbol.toUpperCase(),
            name: name || symbol.toUpperCase(),
            c: response.data.c,
            dp: response.data.dp,
          },
        ]);
      } else {
        toast.error("Stock not found");
      }
    } catch (error) {
      toast.error("Stock not found");
    } finally {
      setIsLoading(false);
    }
  };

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
      const isWatched = watchlist.some(w => w.symbol === symbol);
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

  const fetchNews = async () => {
    try {
      const region = localStorage.getItem('marketRegion') || 'US';
      const res = await axios.get(`http://127.0.0.1:5000/stock/news?region=${region}`);
      if (res.data && res.data.length > 0) {
        setMarketNews(res.data);
      }
    } catch (e) {
      console.log("Failed to fetch news");
    }
  };

  const handleSearch = async () => {
    if (!searchSymbol.trim()) return;
    setIsLoading(true);
    setCurrentPage(1);
    try {
      const res = await axios.get(`http://127.0.0.1:5000/stock/search/${searchSymbol}`);
      if (res.data && res.data.length > 0) {
        const fetchedStocks = await Promise.all(
          res.data.map(async (resItem) => {
            try {
              const response = await axios.get(`http://127.0.0.1:5000/stock/${resItem.symbol}`);
              return { ...response.data, symbol: resItem.symbol, name: resItem.description, c: response.data.c, dp: response.data.dp };
            } catch (err) {
              return null;
            }
          })
        );
        
        setStocks(fetchedStocks.filter(s => s !== null));
        setSearchResults([]);
      } else {
        toast.error("No matching companies found.");
        setIsLoading(false);
      }
    } catch (e) {
      toast.error("Search failed.");
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTrendingStocks();
    fetchWatchlist();
    fetchNews();

    const handleRegionChange = () => {
      fetchTrendingStocks();
      fetchNews();
      setSearchSymbol("");
      setSearchResults([]);
    };
    window.addEventListener('regionChange', handleRegionChange);
    return () => window.removeEventListener('regionChange', handleRegionChange);
  }, []);

  useEffect(() => {
    if (searchSymbol.trim() === "") {
      fetchTrendingStocks();
      setSearchResults([]);
    }
  }, [searchSymbol]);

  // Modal Actions
  const openTradeModal = (stock, type) => {
    setTradeModal({ isOpen: true, type: type === 'buy' ? 'Buy' : 'Sell', stock });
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

  return (
    <div className="min-h-screen bg-[#020617] text-white pb-20">
      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-10">
        <h1 className="text-5xl font-bold text-green-400 mb-4">Stock Market</h1>
        <p className="text-slate-400 text-xl mb-12">Search for stocks or browse trending companies.</p>

        {/* SEARCH BAR */}
        <div className="flex max-w-2xl gap-4 mb-12">
          <input
            type="text"
            placeholder="Search by stock ticker (e.g., AAPL, GOOGL)"
            value={searchSymbol}
            onChange={(e) => setSearchSymbol(e.target.value)}
            className="flex-1 bg-slate-800 border border-slate-700 rounded-2xl px-6 py-4 text-xl outline-none focus:border-green-500 transition"
          />
          <button 
            onClick={handleSearch} 
            className="bg-green-500 hover:bg-green-600 px-8 py-4 rounded-2xl font-bold text-xl transition shadow-lg shadow-green-500/20"
          >
            Search
          </button>
        </div>

        {/* STOCKS GRID */}
        {isLoading ? (
          <p className="text-slate-400 text-2xl">Loading market data...</p>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {stocks.slice((currentPage - 1) * 6, currentPage * 6).map((stock, index) => {
                const isIndian = stock.symbol.includes('.') || stock.symbol.includes('.NS') || stock.symbol.includes('.BO');
                const currencySign = isIndian ? "₹" : "$";
                const symbolFontSize = "text-xl md:text-2xl font-bold";
                const priceFontSize = "text-xl md:text-2xl font-bold";
                return (
                  <div key={index} className="bg-slate-800 border border-slate-700 rounded-3xl p-6 flex flex-col justify-between hover:border-slate-500 transition min-w-0">
                    <div className="flex justify-between items-start mb-6 gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className={`${symbolFontSize} mb-1 flex items-center gap-1.5 truncate`}>
                          <span className="truncate">{stock.symbol}</span>
                          <button 
                            onClick={() => toggleWatchlist(stock.symbol)} 
                            className="text-xl hover:scale-110 transition -mt-0.5 outline-none shrink-0"
                            title="Add to Watchlist"
                          >
                            {watchlist.some(w => w.symbol === stock.symbol) ? '⭐' : '☆'}
                          </button>
                        </h3>
                        <p className="text-slate-400 text-sm truncate">{stock.name || "Stock"}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`${priceFontSize} mb-1`}>{currencySign}{stock.c?.toFixed(2)}</p>
                        <p className={`text-sm md:text-base font-semibold ${stock.dp >= 0 ? "text-green-400" : "text-red-400"}`}>
                          {stock.dp >= 0 ? "▲" : "▼"} {Math.abs(stock.dp).toFixed(2)}%
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3 mt-auto">
                      <button 
                        onClick={() => openTradeModal(stock, 'buy')}
                        className="flex-1 bg-green-500/10 text-green-400 hover:bg-green-500 hover:text-slate-900 border border-green-500/50 transition py-3 rounded-2xl font-bold text-lg"
                      >
                        Buy
                      </button>
                      <button 
                        onClick={() => openTradeModal(stock, 'sell')}
                        className="flex-1 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-slate-900 border border-red-500/50 transition py-3 rounded-2xl font-bold text-lg"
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

            {/* PAGINATION BUTTONS */}
            {Math.ceil(stocks.length / 6) > 1 && (
              <div className="flex justify-center items-center gap-6 mt-12">
                <button 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 px-6 py-3 rounded-full font-bold transition"
                >
                  ← Previous
                </button>
                <span className="text-slate-400 font-bold text-lg">Page {currentPage} of {Math.ceil(stocks.length / 6)}</span>
                <button 
                  onClick={() => setCurrentPage(p => Math.min(Math.ceil(stocks.length / 6), p + 1))}
                  disabled={currentPage === Math.ceil(stocks.length / 6)}
                  className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 px-6 py-3 rounded-full font-bold transition"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}

        {/* ALTERNATIVE SEARCH RESULTS */}
        {searchResults.length > 0 && (
          <div className="mt-12">
            <h2 className="text-2xl font-bold mb-6 text-slate-300">Other matches for "{searchSymbol}"</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {searchResults.map((res, i) => (
                <div 
                  key={i} 
                  onClick={() => {
                     setSearchSymbol(res.symbol);
                     setSearchResults([]);
                     fetchStockData(res.symbol, res.description);
                  }}
                  className="bg-slate-800 border border-slate-700 hover:border-green-500 rounded-2xl p-5 cursor-pointer transition shadow-lg flex justify-between items-center group"
                >
                  <div>
                    <h3 className="font-bold text-xl text-green-400 group-hover:text-green-300">{res.symbol}</h3>
                    <p className="text-slate-400 text-sm truncate max-w-[200px] mt-1">{res.description}</p>
                  </div>
                  <div className="text-slate-500 group-hover:text-green-500 transition">
                    →
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MARKET NEWS */}
        <div className="mt-16">
          <div className="flex justify-between items-end mb-8">
            <div>
              <h2 className="text-4xl font-bold text-white mb-2">Live Market News</h2>
              <p className="text-slate-400 text-lg">Top stories affecting your selected region</p>
            </div>
            
            <div className="flex gap-3">
              <button 
                onClick={() => scrollNews('left')}
                className="bg-slate-800 hover:bg-slate-700 w-12 h-12 rounded-full flex items-center justify-center text-2xl transition border border-slate-700 hover:border-green-500"
              >
                ←
              </button>
              <button 
                onClick={() => scrollNews('right')}
                className="bg-slate-800 hover:bg-slate-700 w-12 h-12 rounded-full flex items-center justify-center text-2xl transition border border-slate-700 hover:border-green-500"
              >
                →
              </button>
            </div>
          </div>

          <div 
            ref={newsContainerRef}
            className="flex gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-6"
            style={{ scrollBehavior: 'smooth' }}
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
                    <img src={news.image} alt="news" className="w-full h-full object-cover group-hover:scale-110 transition duration-500" />
                  </div>
                ) : (
                  <div className="w-full h-36 bg-slate-700 shrink-0 flex items-center justify-center">
                    <span className="text-slate-500 text-4xl">📰</span>
                  </div>
                )}
                <div className="p-5 flex flex-col h-full justify-between">
                  <div>
                    <h3 className="text-base font-bold mb-2 group-hover:text-green-400 transition leading-snug line-clamp-3">{news.headline}</h3>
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

      {/* TRADE MODAL */}
      {tradeModal.isOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-slate-800 border border-slate-700 p-8 rounded-3xl w-full max-w-md shadow-2xl">
            <h2 className="text-3xl font-bold mb-2">
              {tradeModal.type} {tradeModal.stock.symbol}
            </h2>
            <p className="text-slate-400 mb-8">Current Price: {tradeModal.stock.symbol.includes('.') ? '₹' : '$'}{tradeModal.stock.price?.toFixed(2)}</p>
            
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
