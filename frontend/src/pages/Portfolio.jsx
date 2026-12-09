import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from "recharts";
import Navbar from "../components/Navbar";
import OrderTicket from "../components/OrderTicket";
import ExitOrdersModal from "../components/ExitOrdersModal";
import API, { errMsg } from "../services/api";
import {
  filterByRegion,
  totalAccountStats,
  holdingStats,
  currencyForRegion,
  fmtMoney,
  fmtPct,
} from "../utils/portfolio";

const PIE_COLORS = ["#4fb37f", "#6f9bc9", "#cfae5e", "#9c8fcc", "#e0665f", "#5fa8a0", "#c48aa8", "#8fae5e", "#c9783f", "#8f939a"];

function Stat({ label, value, sub, tone }) {
return (
  <div className="bg-slate-800 rounded-lg p-5 border border-slate-700">
    <p className="text-slate-400 text-sm mb-1">{label}</p>
    <p className={`text-2xl font-bold ${tone === "up" ? "text-green-400" : tone === "down" ? "text-red-400" : ""}`}>{value}</p>
    {sub && <p className={`text-sm ${tone === "up" ? "text-green-400" : tone === "down" ? "text-red-400" : "text-slate-400"}`}>{sub}</p>}
  </div>
);
}

export default function Portfolio() {
  const [portfolio, setPortfolio] = useState([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [initialBalance, setInitialBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [region, setRegion] = useState(localStorage.getItem('marketRegion') || 'US');
  const [performance, setPerformance] = useState([]);
  const [orders, setOrders] = useState([]);
  const [ticket, setTicket] = useState(null);
  const [exitFor, setExitFor] = useState(null);

  const fetchAll = async () => {
    try {
      const [pf, perf, ord] = await Promise.all([
        API.get("/stock/portfolio"),
        API.get("/stock/performance").catch(() => ({ data: [] })),
        API.get("/orders").catch(() => ({ data: [] })),
      ]);
      setWalletBalance(pf.data.wallet_balance || 0);
      setInitialBalance(pf.data.initial_balance || pf.data.wallet_balance || 0);
      setPortfolio(pf.data.holdings || []);
      setPerformance(perf.data || []);
      setOrders((ord.data || []).filter((o) => o.status === "PENDING"));
    } catch (error) {
      console.log(error);
      toast.error("Failed to load portfolio");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    const handleRegion = () => setRegion(localStorage.getItem('marketRegion') || 'US');
    window.addEventListener('regionChange', handleRegion);
    return () => window.removeEventListener('regionChange', handleRegion);
  }, []);

  const closePosition = async (symbol) => {
    if (!window.confirm(`Sell all shares of ${symbol} at market price?`)) return;
    try {
      const r = await API.post("/trade/close", { stock_symbol: symbol });
      toast.success(r.data.message);
      fetchAll();
    } catch (e) {
      toast.error(errMsg(e, "Could not close position"));
    }
  };

  const filtered = filterByRegion(portfolio, region);
  const { portfolioValue, profitLoss, profitLossPercent } = totalAccountStats(walletBalance, filtered, initialBalance);
  const cur = currencyForRegion(region);
  const invested = filtered.reduce((s, h) => s + holdingStats(h).totalCost, 0);
  const unrealized = filtered.reduce((s, h) => s + holdingStats(h).profitLoss, 0);
  const dayPL = filtered.reduce((s, h) => {
    const { totalValue } = holdingStats(h);
    const dp = Number(h.day_change_pct) || 0;
    return s + (totalValue - totalValue / (1 + dp / 100));
  }, 0);
  const allocation = filtered.map((h) => ({ name: h.symbol, value: holdingStats(h).totalValue }));


  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-8">
        <h1 className="text-3xl font-semibold text-slate-100 mb-1">Positions</h1>
        <p className="text-slate-400 mb-6">Your open positions, P/L, allocation and account performance.</p>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <Stat label="Account value" value={fmtMoney(walletBalance + portfolioValue, cur)} sub={`${fmtPct(profitLossPercent)} all-time`} tone={profitLoss >= 0 ? "up" : "down"} />
          <Stat label="Cash (buying power)" value={fmtMoney(walletBalance, cur)} />
          <Stat label={`Invested (${region})`} value={fmtMoney(invested, cur)} sub={`Market value ${fmtMoney(portfolioValue, cur)}`} />
          <Stat label="Unrealized P/L" value={fmtMoney(unrealized, cur)} sub={invested ? fmtPct(unrealized / invested * 100) : null} tone={unrealized >= 0 ? "up" : "down"} />
          <Stat label="Today's P/L" value={fmtMoney(dayPL, cur)} tone={dayPL >= 0 ? "up" : "down"} />
        </div>

        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 bg-slate-800 rounded-lg p-5 border border-slate-700">
            <h3 className="font-bold mb-3">Account value over time</h3>
            {performance.length < 2 ? (
              <p className="text-slate-400 text-sm h-56 flex items-center justify-center text-center">
                Not enough history yet. A point is saved each time you open this page (every 15 min at most) and whenever the AI bot runs.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={230}>
                <AreaChart data={performance}>
                  <defs>
                    <linearGradient id="eq" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4fb37f" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#4fb37f" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" tick={{ fill: "#8f939a", fontSize: 11 }} minTickGap={40} />
                  <YAxis tick={{ fill: "#8f939a", fontSize: 11 }} domain={["auto", "auto"]} width={80} />
                  <Tooltip contentStyle={{ background: "#16171a", border: "1px solid #2e3035" }} formatter={(v) => fmtMoney(v, cur)} />
                  <Area type="monotone" dataKey="equity" stroke="#4fb37f" fill="url(#eq)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="bg-slate-800 rounded-lg p-5 border border-slate-700">
            <h3 className="font-bold mb-3">Allocation</h3>
            {allocation.length === 0 ? (
              <p className="text-slate-400 text-sm">No positions.</p>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={170}>
                  <PieChart>
                    <Pie data={allocation} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2}>
                      {allocation.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: "#16171a", border: "1px solid #2e3035" }} formatter={(v) => fmtMoney(v, cur)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1 text-sm max-h-28 overflow-y-auto">
                  {allocation.map((a, i) => (
                    <div key={a.name} className="flex justify-between">
                      <span><span className="inline-block w-2 h-2 rounded-full mr-2" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />{a.name}</span>
                      <span className="text-slate-400">{portfolioValue ? (a.value / portfolioValue * 100).toFixed(1) : 0}%</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {isLoading ? (
          <p className="text-slate-400 text-xl">Loading positions...</p>
        ) : filtered.length === 0 ? (
          <div className="bg-slate-800 rounded-xl p-12 text-center">
            <h2 className="text-2xl font-bold text-slate-300 mb-3">No {region === 'India' ? 'Indian' : 'US'} positions yet</h2>
            <p className="text-slate-500">Head to the <Link to="/market" className="text-green-400 underline">Market</Link> to buy your first stock, or read <Link to="/learn" className="text-green-400 underline">Learn</Link> first.</p>
          </div>
        ) : (
          <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-700/60 text-slate-300">
                <tr>
                  {["Symbol", "Qty", "Avg cost", "LTP", "Day", "Market value", "Unrealized P/L", "Weight", "Exits", ""].map((h) => (
                    <th key={h} className="p-3 text-left font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const s = holdingStats(item);
                  const up = s.profitLoss >= 0;
                  const dp = Number(item.day_change_pct) || 0;
                  const exits = orders.filter((o) => o.symbol === item.symbol && o.side === "SELL");
                  return (
                    <tr key={item.symbol} className="border-t border-slate-700 hover:bg-slate-700/30">
                      <td className="p-3 font-bold text-base">{item.symbol}</td>
                      <td className="p-3">{item.quantity}</td>
                      <td className="p-3">{fmtMoney(item.average_price, cur)}</td>
                      <td className="p-3">{fmtMoney(s.price, cur)}</td>
                      <td className={`p-3 ${dp >= 0 ? "text-green-400" : "text-red-400"}`}>{fmtPct(dp)}</td>
                      <td className="p-3">{fmtMoney(s.totalValue, cur)}</td>
                      <td className={`p-3 font-semibold ${up ? "text-green-400" : "text-red-400"}`}>
                        {fmtMoney(s.profitLoss, cur)} <span className="text-xs">({fmtPct(s.profitLossPercent)})</span>
                      </td>
                      <td className="p-3 text-slate-400">{portfolioValue ? (s.totalValue / portfolioValue * 100).toFixed(1) : 0}%</td>
                      <td className="p-3 text-xs">
                        {exits.length === 0 ? <span className="text-yellow-500">None</span> : exits.map((o) => (
                          <div key={o.id} className={o.order_type === "LIMIT" ? "text-green-400" : "text-red-400"}>
                            {o.order_type === "LIMIT" ? "TP" : o.order_type === "TRAILING" ? `Trail ${o.trail_pct}%` : "SL"} {Number(o.target_price).toFixed(2)}
                          </div>
                        ))}
                      </td>
                      <td className="p-3">
                        <div className="flex gap-1 justify-end">
                          <button onClick={() => setTicket({ symbol: item.symbol, side: "BUY", price: s.price })} className="px-2 py-1 rounded bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-slate-900 text-xs font-bold">Buy</button>
                          <button onClick={() => setTicket({ symbol: item.symbol, side: "SELL", price: s.price, maxQty: item.quantity })} className="px-2 py-1 rounded bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-slate-900 text-xs font-bold">Sell</button>
                          <button onClick={() => setExitFor({ ...item, current_price: s.price })} className="px-2 py-1 rounded bg-slate-600 hover:bg-slate-500 text-xs font-bold">SL/TP</button>
                          <button onClick={() => closePosition(item.symbol)} className="px-2 py-1 rounded bg-slate-900 hover:bg-red-600 text-xs font-bold">Close</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {ticket && <OrderTicket {...ticket} onClose={() => setTicket(null)} onDone={fetchAll} />}
      {exitFor && <ExitOrdersModal position={exitFor} onClose={() => setExitFor(null)} onDone={fetchAll} />}
    </div>
  );
}
