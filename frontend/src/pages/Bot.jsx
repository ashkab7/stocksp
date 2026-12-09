import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend, ReferenceLine } from "recharts";
import Navbar from "../components/Navbar";
import API, { errMsg } from "../services/api";
import { fmtMoney, fmtPct, currencyForSymbol } from "../utils/portfolio";

const STRATEGY_ICONS = { momentum: "", mean_reversion: "", balanced: "" };

function Setup({ strategies, rules, onCreate, busy, initial }) {
  const [strategy, setStrategy] = useState(initial?.strategy || "balanced");
  const [region, setRegion] = useState(initial?.region || localStorage.getItem("marketRegion") || "US");
  const [name, setName] = useState(initial?.name || "StockBot");

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <h2 className="text-2xl font-bold mb-1">{initial ? "Restart the race" : "Create your AI rival"}</h2>
      <p className="text-slate-400 mb-5">
        The bot starts with exactly the same account value you have right now. From then on, both of you are measured from the same starting line.
      </p>
      <div className="grid md:grid-cols-3 gap-3 mb-5">
        {Object.entries(strategies).map(([key, s]) => (
          <button key={key} onClick={() => setStrategy(key)}
            className={`text-left p-4 rounded-lg border transition ${strategy === key ? "border-green-400 bg-green-500/10" : "border-slate-700 bg-slate-900 hover:border-slate-500"}`}>
            <p className="text-lg font-bold">{STRATEGY_ICONS[key]} {s.label}</p>
            <p className="text-sm text-slate-400 mt-1">{s.description}</p>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-3 items-end">
        <div>
          <label className="text-sm text-slate-400">Bot name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="block bg-slate-700 rounded-xl px-3 py-2" />
        </div>
        <div>
          <label className="text-sm text-slate-400">Market</label>
          <select value={region} onChange={(e) => setRegion(e.target.value)} className="block bg-slate-700 rounded-xl px-3 py-2">
            <option value="US">🇺🇸 US stocks</option>
            <option value="India">🇮🇳 Indian stocks (NSE)</option>
          </select>
        </div>
        <button disabled={busy} onClick={() => onCreate({ strategy, region, name })}
          className="bg-green-500 hover:bg-green-600 disabled:opacity-50 px-6 py-2.5 rounded-xl font-bold">
          {busy ? "Bot is analysing the market..." : initial ? "Restart race" : "Start the race"}
        </button>
      </div>
      {rules && (
        <p className="text-xs text-slate-500 mt-4">
          Risk rules: max {rules.max_positions} positions, equal-weight sizing, stop-loss at {rules.stop_loss_pct}%, take-profit at +{rules.take_profit_pct}%.
          It re-checks the market automatically every {rules.auto_run_minutes} minutes while the backend is running.
        </p>
      )}
    </div>
  );
}

function Card({ who, title, ret, equity, extra, win }) {
  return (
  <div className={`rounded-xl p-6 border ${win ? "border-green-400 bg-green-500/10" : "border-slate-700 bg-slate-800"}`}>
    <div className="flex justify-between items-center">
      <p className="text-slate-300 font-semibold">{title}</p>
      {win && <span className="text-xs bg-green-500 text-slate-900 font-bold px-2 py-1 rounded-full">LEADING</span>}
    </div>
    <p className={`text-4xl font-semibold mt-2 ${ret >= 0 ? "text-green-400" : "text-red-400"}`}>{fmtPct(ret)}</p>
    <p className="text-slate-400 mt-1">{fmtMoney(equity)} account value</p>
    <div className="grid grid-cols-3 gap-2 mt-4 text-sm">
      {extra.map(([k, v]) => (
        <div key={k}><p className="text-slate-500 text-xs">{k}</p><p className="font-semibold">{v}</p></div>
      ))}
    </div>
    <p className="text-xs text-slate-500 mt-3">{who}</p>
  </div>
);
}

export default function Bot() {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showSetup, setShowSetup] = useState(false);

  const load = () => API.get("/bot").then((r) => setState(r.data)).catch((e) => toast.error(errMsg(e, "Failed to load bot")));
  useEffect(() => {
    load();
    const id = setInterval(load, 60000);
    return () => clearInterval(id);
  }, []);

  const create = async (opts) => {
    setBusy(true);
    try {
      const r = await API.post(state?.exists ? "/bot/reset" : "/bot/create", opts);
      toast.success(r.data.message);
      setShowSetup(false);
      await load();
    } catch (e) {
      toast.error(errMsg(e, "Could not start bot"));
    } finally {
      setBusy(false);
    }
  };

  const runNow = async () => {
    setBusy(true);
    try {
      const r = await API.post("/bot/run");
      toast.success(r.data.message);
      await load();
    } catch (e) {
      toast.error(errMsg(e, "Bot run failed"));
    } finally {
      setBusy(false);
    }
  };

  if (!state) {
    return (<div className="min-h-screen bg-slate-950 text-white"><Navbar /><p className="p-10 text-slate-400">Loading...</p></div>);
  }

  const strategies = state.strategies || {};

  if (!state.exists) {
    return (
      <div className="min-h-screen bg-slate-950 text-white">
        <Navbar />
        <div className="max-w-5xl mx-auto px-6 py-8">
          <h1 className="text-3xl font-semibold text-slate-100 mb-1">You vs the AI Bot</h1>
          <p className="text-slate-400 mb-6">Pick a trading style for your AI opponent. It trades its own simulated portfolio, explains every decision, and you can see who's winning at any time.</p>
          {Object.keys(strategies).length > 0 && <Setup strategies={strategies} rules={state.rules} onCreate={create} busy={busy} />}
        </div>
      </div>
    );
  }

  const { bot, user, series, leader } = state;
  const gap = user.return_pct - bot.return_pct;
  const holdingsValue = bot.holdings.reduce((s, h) => s + h.quantity * h.current_price, 0);


  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-semibold text-slate-100">You vs {bot.name}</h1>
            <p className="text-slate-400">
              {STRATEGY_ICONS[bot.strategy]} {bot.strategy_info?.label} · {bot.region === "India" ? "🇮🇳 NSE" : "🇺🇸 US"} · race started {bot.created_at} UTC · last bot run {bot.last_run_at || "never"} UTC
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={runNow} disabled={busy} className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 px-4 py-2 rounded-xl font-bold">
              {busy ? "Thinking..." : "Run bot now"}
            </button>
            <button onClick={() => setShowSetup(!showSetup)} className="bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-xl font-bold">Change strategy / restart</button>
          </div>
        </div>

        {showSetup && <div className="mb-6"><Setup strategies={strategies} rules={state.rules} onCreate={create} busy={busy} initial={bot} /></div>}

        <div className={`rounded-lg p-4 mb-6 text-center font-semibold ${leader === "user" ? "bg-green-500/15 text-green-300" : leader === "bot" ? "bg-purple-500/15 text-purple-300" : "bg-slate-800 text-slate-300"}`}>
          {leader === "user" && `You're beating the bot by ${Math.abs(gap).toFixed(2)} percentage points!`}
          {leader === "bot" && `The bot is ahead by ${Math.abs(gap).toFixed(2)} percentage points. Check its trade log below to see what it's doing.`}
          {leader === "tie" && "It's a tie so far. Make your move!"}
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-6">
          <Card who="Return since the race started (your deposits/withdrawals after that will affect this)." title={`${user.username} (you)`}
            ret={user.return_pct} equity={user.equity} win={leader === "user"}
            extra={[["Trades in race", user.trades_since_bot_start], ["Win rate", user.win_rate != null ? `${user.win_rate.toFixed(0)}%` : "—"], ["All-time return", fmtPct(user.all_time_return_pct)]]} />
          <Card who={bot.strategy_info?.description} title={bot.name}
            ret={bot.return_pct} equity={bot.equity} win={leader === "bot"}
            extra={[["Trades", bot.trade_count], ["Win rate", bot.win_rate != null ? `${bot.win_rate.toFixed(0)}%` : "—"], ["Realized P/L", fmtMoney(bot.realized_pnl)]]} />
        </div>

        <div className="bg-slate-800 rounded-lg p-5 border border-slate-700 mb-6">
          <h3 className="font-bold mb-3">Race chart: return % since start</h3>
          {series.length < 2 ? (
            <p className="text-slate-400 text-sm">The chart fills in each time the bot runs (every 30 minutes, or when you press "Run bot now").</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={series}>
                <XAxis dataKey="time" tick={{ fill: "#8f939a", fontSize: 11 }} minTickGap={40} />
                <YAxis tick={{ fill: "#8f939a", fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ background: "#16171a", border: "1px solid #2e3035" }} formatter={(v) => `${Number(v).toFixed(2)}%`} />
                <Legend />
                <ReferenceLine y={0} stroke="#475569" />
                <Line type="monotone" dataKey="user" name="You" stroke="#4fb37f" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="bot" name={bot.name} stroke="#9c8fcc" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="bg-slate-800 rounded-lg p-5 border border-slate-700">
            <h3 className="font-bold mb-1">Bot holdings</h3>
            <p className="text-xs text-slate-400 mb-3">Cash {fmtMoney(bot.cash)} · Invested {fmtMoney(holdingsValue)}</p>
            {bot.holdings.length === 0 ? <p className="text-slate-400 text-sm">All cash. No stock passed its buy rules right now.</p> : (
              <table className="w-full text-sm">
                <thead className="text-slate-400"><tr><th className="text-left p-1">Stock</th><th className="text-left p-1">Qty</th><th className="text-left p-1">P/L</th></tr></thead>
                <tbody>
                  {bot.holdings.map((h) => {
                    const pl = (h.current_price - h.average_price) * h.quantity;
                    const pct = (h.current_price / h.average_price - 1) * 100;
                    return (
                      <tr key={h.symbol} className="border-t border-slate-700">
                        <td className="p-1 font-semibold">{h.symbol}</td>
                        <td className="p-1">{h.quantity}</td>
                        <td className={`p-1 ${pl >= 0 ? "text-green-400" : "text-red-400"}`}>{fmtMoney(pl, currencyForSymbol(h.symbol))} ({fmtPct(pct, 1)})</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          <div className="lg:col-span-2 bg-slate-800 rounded-lg p-5 border border-slate-700">
            <h3 className="font-bold mb-1">Bot trade log: why it traded</h3>
            <p className="text-xs text-slate-400 mb-3">Every decision comes with the indicators behind it. Terms like RSI and moving averages are explained in <Link to="/learn" className="text-green-400 underline">Learn</Link>.</p>
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {bot.trades.length === 0 && <p className="text-slate-400 text-sm">No trades yet.</p>}
              {bot.trades.map((t, i) => (
                <div key={i} className="bg-slate-900 rounded-xl p-3">
                  <div className="flex justify-between text-sm">
                    <span>
                      <span className={`font-bold ${t.side === "BUY" ? "text-green-400" : "text-red-400"}`}>{t.side}</span>{" "}
                      <b>{t.quantity} {t.symbol}</b> @ {currencyForSymbol(t.symbol)}{Number(t.price).toFixed(2)}
                      {t.realized_pnl != null && <span className={`ml-2 ${t.realized_pnl >= 0 ? "text-green-400" : "text-red-400"}`}>{fmtMoney(t.realized_pnl, currencyForSymbol(t.symbol))}</span>}
                    </span>
                    <span className="text-slate-500 text-xs">{t.created_at}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{t.reason}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500 mt-6">
          How it works: the bot is a rule-based quantitative strategy (no real money, no guarantees). Each run it pulls 6 months of daily prices for {bot.region === "India" ? "22 large NSE stocks" : "25 large US stocks"},
          computes moving averages, 20-day momentum, RSI and volatility, sells positions that hit the stop-loss/take-profit or lose their signal, then buys the strongest signals with equal position sizes.
        </p>
      </div>
    </div>
  );
}
