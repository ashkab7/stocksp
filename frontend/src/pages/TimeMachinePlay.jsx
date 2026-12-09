import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, ReferenceLine, Legend } from "recharts";
import Navbar from "../components/Navbar";
import API, { errMsg } from "../services/api";
import { fmtMoney, fmtPct } from "../utils/portfolio";

const fmtDate = (d) => new Date(d + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });

function newGame(cash) {
  return { day: 0, cash, holdings: {}, trades: [], equity: [cash], seen: [], started: true, finished: false, saved: false };
}

/** Last known price on or before `day` (handles stocks that list mid-scenario). */
function priceAt(stock, day) {
  return stock.closes[day] ?? null;
}

function equityAt(game, stocks, day) {
  let value = game.cash;
  for (const [sym, h] of Object.entries(game.holdings)) {
    const st = stocks.find((s) => s.symbol === sym);
    value += h.qty * ((st && priceAt(st, day)) ?? h.avg);
  }
  return value;
}

function maxDrawdown(series) {
  let peak = -Infinity, dd = 0;
  for (const v of series) {
    peak = Math.max(peak, v);
    dd = Math.min(dd, (v - peak) / peak);
  }
  return dd * 100;
}

export default function TimeMachinePlay() {
  const { id } = useParams();
  const storageKey = `tm:${id}`;
  const [scenario, setScenario] = useState(null);
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [game, setGame] = useState(() => {
    try { return JSON.parse(localStorage.getItem(storageKey)) || null; } catch { return null; }
  });
  const [news, setNews] = useState(null);        // event shown in the popup
  const [selected, setSelected] = useState(null); // symbol shown on chart (null = index)
  const [qty, setQty] = useState({});

  useEffect(() => {
    API.get(`/history-sim/scenarios/${id}`).then((r) => setScenario(r.data)).catch(() => setLoadError("Scenario not found."));
    API.get(`/history-sim/scenarios/${id}/prices`).then((r) => setData(r.data))
      .catch((e) => setLoadError(errMsg(e, "Could not load historical prices. Is the backend running and online?")));
  }, [id]);

  useEffect(() => {
    if (game) localStorage.setItem(storageKey, JSON.stringify(game));
  }, [game, storageKey]);

  // Reaching the last day ends the game; a finished game is saved once.
  useEffect(() => {
    if (!game || !data || !scenario || !game.started) return;
    const lastDay = data.dates.length - 1;
    if (game.day >= lastDay && !game.finished) {
      setGame((g) => ({ ...g, finished: true }));
      return;
    }
    if (game.finished && !game.saved) {
      const idxCloses = data.index.closes;
      API.post("/history-sim/results", {
        scenario_id: id,
        final_equity: equityAt(game, data.stocks, lastDay),
        index_return_pct: (idxCloses[lastDay] / idxCloses[0] - 1) * 100,
        trades: game.trades.length,
      }).catch(() => {});
      setGame((g) => ({ ...g, saved: true }));
    }
  }, [game, data, scenario, id]);

  // Map each news event to the first trading day on or after its date.
  const eventDays = useMemo(() => {
    if (!scenario || !data) return [];
    return scenario.events.map((ev, i) => {
      const day = data.dates.findIndex((d) => d >= ev.date);
      return { ...ev, i, day: day === -1 ? data.dates.length - 1 : day };
    });
  }, [scenario, data]);

  if (loadError) {
    return (
      <div className="min-h-screen bg-slate-950 text-white"><Navbar />
        <div className="max-w-3xl mx-auto p-8">
          <p className="text-red-400 mb-4">{loadError}</p>
          <Link to="/time-machine" className="underline text-slate-300">Back to all events</Link>
        </div>
      </div>
    );
  }

  if (!scenario || !data) {
    return (
      <div className="min-h-screen bg-slate-950 text-white"><Navbar />
        <div className="max-w-3xl mx-auto p-8 text-slate-400">
          Loading historical prices... The first time you open an event this can take up to 30 seconds while data downloads. After that it loads instantly.
        </div>
      </div>
    );
  }

  const cur = scenario.region === "India" ? "₹" : "$";
  const last = data.dates.length - 1;
  const stocks = data.stocks;

  // ------------------------------------------------ intro screen
  if (!game || !game.started) {
    return (
      <div className="min-h-screen bg-slate-950 text-white"><Navbar />
        <div className="max-w-3xl mx-auto px-6 py-10">
          <Link to="/time-machine" className="text-slate-400 text-sm hover:text-white">← All events</Link>
          <p className="text-xs text-slate-500 font-mono mt-6">{scenario.year} · {scenario.region === "India" ? "India" : "US / Global"} · {scenario.difficulty}</p>
          <h1 className="text-3xl font-semibold mt-1 mb-4">{scenario.title}</h1>
          <p className="text-slate-300 leading-relaxed mb-6">{scenario.intro}</p>
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 mb-6 text-sm text-slate-300 space-y-2">
            <p>You start on <b>{fmtDate(data.dates[0])}</b> with <b>{fmtMoney(scenario.start_cash, cur)}</b> in cash. The replay ends on <b>{fmtDate(data.dates[last])}</b> ({data.dates.length} trading days).</p>
            <p>Each trade fills at that day's closing price. Move forward a day, a week or a month at a time. When news breaks, the replay pauses and shows you the headline.</p>
            <p>Your goal: finish with a better return than simply buying the {data.index.name} on day one and holding it.</p>
            {data.missing?.length > 0 && <p className="text-slate-500">Not available for this period: {data.missing.join(", ")}.</p>}
          </div>
          <button onClick={() => setGame(newGame(scenario.start_cash))} className="bg-green-500 hover:bg-green-600 px-6 py-3 rounded-lg font-semibold">
            Start in {data.dates[0].slice(0, 4)}
          </button>
        </div>
      </div>
    );
  }

  const day = game.day;
  const date = data.dates[day];
  const idx = data.index.closes;
  const indexRet = (idx[day] / idx[0] - 1) * 100;
  const equity = equityAt(game, stocks, day);
  const myRet = (equity / scenario.start_cash - 1) * 100;
  const revealed = eventDays.filter((e) => e.day <= day);
  const nextEvent = eventDays.find((e) => e.day > day);

  // ------------------------------------------------ actions
  const advance = (steps) => {
    if (game.finished) return;
    let d = day;
    const equitySeries = [...game.equity];
    let hit = null;
    for (let k = 0; k < steps && d < last; k++) {
      d += 1;
      equitySeries[d] = equityAt(game, stocks, d);
      const ev = eventDays.find((e) => e.day === d && !game.seen.includes(e.i));
      if (ev) { hit = ev; break; }
    }
    const seen = hit ? [...game.seen, hit.i] : game.seen;
    setGame({ ...game, day: d, equity: equitySeries, seen });
    if (hit) setNews(hit);
  };

  const trade = (stock, side, amount) => {
    const price = priceAt(stock, day);
    const q = parseInt(amount ?? qty[stock.symbol] ?? 0);
    if (!price) return toast.error(`${stock.symbol} isn't trading yet on this date`);
    if (!q || q < 1) return toast.error("Enter a quantity");
    const h = game.holdings[stock.symbol] || { qty: 0, avg: 0 };
    const holdings = { ...game.holdings };
    let cash = game.cash;
    if (side === "BUY") {
      if (q * price > cash + 1e-6) return toast.error("Not enough cash");
      cash -= q * price;
      holdings[stock.symbol] = { qty: h.qty + q, avg: (h.avg * h.qty + price * q) / (h.qty + q) };
    } else {
      if (q > h.qty) return toast.error(`You only own ${h.qty}`);
      cash += q * price;
      if (h.qty - q === 0) delete holdings[stock.symbol];
      else holdings[stock.symbol] = { ...h, qty: h.qty - q };
    }
    const trades = [...game.trades, { day, date, symbol: stock.symbol, side, qty: q, price, pnl: side === "SELL" ? (price - h.avg) * q : null }];
    const next = { ...game, cash, holdings, trades };
    next.equity = [...game.equity];
    next.equity[day] = equityAt(next, stocks, day);
    setGame(next);
    setQty({ ...qty, [stock.symbol]: "" });
    toast.success(`${side === "BUY" ? "Bought" : "Sold"} ${q} ${stock.symbol} at ${cur}${price.toFixed(2)}`);
  };

  const finish = () => {
    // Jump to the end, holding current positions, so results compare over the full period.
    const equitySeries = [...game.equity];
    for (let d = day + 1; d <= last; d++) equitySeries[d] = equityAt(game, stocks, d);
    setGame({ ...game, day: last, equity: equitySeries, seen: eventDays.map((e) => e.i), finished: true });
  };

  const restart = () => {
    if (!window.confirm("Restart this event from day one?")) return;
    setGame(newGame(scenario.start_cash));
    setSelected(null);
  };

  // ------------------------------------------------ chart data
  const sel = selected ? stocks.find((s) => s.symbol === selected) : null;
  const chartData = data.dates.slice(0, day + 1).map((d, i) => ({
    date: d,
    price: sel ? sel.closes[i] : idx[i],
    you: game.equity[i] != null ? +((game.equity[i] / scenario.start_cash - 1) * 100).toFixed(2) : null,
    index: +((idx[i] / idx[0] - 1) * 100).toFixed(2),
  }));

  // ------------------------------------------------ results
  if (game.finished) {
    const finalEq = equityAt(game, stocks, last);
    const finalRet = (finalEq / scenario.start_cash - 1) * 100;
    const finalIdx = (idx[last] / idx[0] - 1) * 100;
    const perf = stocks.filter((s) => s.closes[0] && s.closes[last]).map((s) => ({ s, r: (s.closes[last] / s.closes[0] - 1) * 100 })).sort((a, b) => b.r - a.r);
    const sells = game.trades.filter((t) => t.side === "SELL");
    const wins = sells.filter((t) => t.pnl > 0).length;
    const myDD = maxDrawdown(game.equity.filter((v) => v != null));
    const idxDD = maxDrawdown(idx);
    const beat = finalRet > finalIdx;

    return (
      <div className="min-h-screen bg-slate-950 text-white"><Navbar />
        <div className="max-w-5xl mx-auto px-6 py-8">
          <Link to="/time-machine" className="text-slate-400 text-sm hover:text-white">← All events</Link>
          <h1 className="text-3xl font-semibold mt-4">{scenario.title}: results</h1>
          <p className="text-slate-400 mb-6">{fmtDate(data.dates[0])} → {fmtDate(data.dates[last])}</p>

          <div className={`rounded-lg p-4 mb-6 font-medium ${beat ? "bg-green-500/10 text-green-300 border border-green-500/30" : "bg-slate-900 text-slate-300 border border-slate-800"}`}>
            {beat ? `You beat the ${data.index.name} by ${(finalRet - finalIdx).toFixed(2)} percentage points.`
              : `The ${data.index.name} beat you by ${(finalIdx - finalRet).toFixed(2)} percentage points.`}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[["Your return", fmtPct(finalRet), finalRet >= 0], [`${data.index.name} (buy & hold)`, fmtPct(finalIdx), finalIdx >= 0],
              ["Your worst drawdown", fmtPct(myDD), false], ["Index worst drawdown", fmtPct(idxDD), false]].map(([k, v, up]) => (
              <div key={k} className="bg-slate-900 border border-slate-800 rounded-lg p-4">
                <p className="text-slate-400 text-xs">{k}</p>
                <p className={`text-2xl font-semibold ${up ? "text-green-400" : "text-red-400"}`}>{v}</p>
              </div>
            ))}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 mb-6">
            <h3 className="font-semibold mb-3">You vs the index</h3>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={chartData}>
                <XAxis dataKey="date" tick={{ fill: "#8f939a", fontSize: 11 }} minTickGap={50} />
                <YAxis tick={{ fill: "#8f939a", fontSize: 11 }} tickFormatter={(v) => `${v}%`} width={50} />
                <Tooltip contentStyle={{ background: "#16171a", border: "1px solid #2e3035" }} formatter={(v) => `${v}%`} />
                <Legend />
                <ReferenceLine y={0} stroke="#45484e" />
                <Line dataKey="you" name="You" stroke="#4fb37f" dot={false} strokeWidth={2} />
                <Line dataKey="index" name={data.index.name} stroke="#8f939a" dot={false} strokeWidth={1.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-5">
              <h3 className="font-semibold mb-2">How each stock did</h3>
              <div className="space-y-1 text-sm max-h-72 overflow-y-auto">
                {perf.map(({ s, r }) => (
                  <div key={s.symbol} className="flex justify-between"><span>{s.name}</span><span className={r >= 0 ? "text-green-400" : "text-red-400"}>{fmtPct(r)}</span></div>
                ))}
              </div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-5">
              <h3 className="font-semibold mb-2">Your trading</h3>
              <p className="text-sm text-slate-300">{game.trades.length} trades · {sells.length} sells · win rate {sells.length ? `${Math.round(wins / sells.length * 100)}%` : "—"}</p>
              <p className="text-sm text-slate-300 mb-3">Final value {fmtMoney(finalEq, cur)}</p>
              <div className="space-y-1 text-xs text-slate-400 max-h-56 overflow-y-auto">
                {game.trades.map((t, i) => (
                  <div key={i}>{t.date} · <span className={t.side === "BUY" ? "text-green-400" : "text-red-400"}>{t.side}</span> {t.qty} {t.symbol} @ {t.price.toFixed(2)}
                    {t.pnl != null && <span className={t.pnl >= 0 ? "text-green-400" : "text-red-400"}> ({fmtMoney(t.pnl, cur)})</span>}</div>
                ))}
                {game.trades.length === 0 && <p>You didn't trade, so you finished in cash at 0%.</p>}
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 mb-6">
            <h3 className="font-semibold mb-2">Lessons from {scenario.title}</h3>
            <ul className="list-disc pl-5 space-y-1 text-slate-300 text-sm">{scenario.takeaways.map((t, i) => <li key={i}>{t}</li>)}</ul>
            <p className="text-sm text-slate-400 mt-3"><b className="text-slate-300">What happened next:</b> {scenario.after}</p>
          </div>

          <div className="flex gap-3">
            <button onClick={restart} className="bg-slate-700 hover:bg-slate-600 px-5 py-2.5 rounded-lg font-medium">Play again</button>
            <Link to="/time-machine" className="bg-green-500 hover:bg-green-600 px-5 py-2.5 rounded-lg font-medium">Try another event</Link>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------ main game screen
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />
      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="flex flex-wrap justify-between items-end gap-4 mb-4">
          <div>
            <Link to="/time-machine" className="text-slate-400 text-xs hover:text-white">← {scenario.title} ({scenario.year})</Link>
            <h1 className="text-2xl font-semibold mt-1">{fmtDate(date)}</h1>
            <p className="text-xs text-slate-500">Day {day + 1} of {data.dates.length}{nextEvent ? "" : " · no more scheduled news"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => advance(1)} className="bg-green-500 hover:bg-green-600 px-4 py-2 rounded-lg font-medium">Next day</button>
            <button onClick={() => advance(5)} className="bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg">+1 week</button>
            <button onClick={() => advance(21)} className="bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg">+1 month</button>
            {nextEvent && <button onClick={() => advance(nextEvent.day - day)} className="bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg">Skip to next news</button>}
            <button onClick={() => { if (window.confirm("Hold your positions until the end date and see your results?")) finish(); }} className="border border-slate-600 hover:bg-slate-800 px-4 py-2 rounded-lg">Finish</button>
            <button onClick={restart} className="text-slate-400 hover:text-white px-2 text-sm">Restart</button>
          </div>
        </div>
        <div className="h-1.5 bg-slate-800 rounded mb-6"><div className="h-full bg-green-500 rounded" style={{ width: `${(day / last) * 100}%` }} /></div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[["Portfolio value", fmtMoney(equity, cur), null], ["Cash", fmtMoney(game.cash, cur), null],
            ["Your return", fmtPct(myRet), myRet >= 0], [`${data.index.name}`, `${idx[day].toLocaleString(undefined, { maximumFractionDigits: 0 })} (${fmtPct(indexRet)})`, indexRet >= 0]].map(([k, v, up]) => (
            <div key={k} className="bg-slate-900 border border-slate-800 rounded-lg p-4">
              <p className="text-slate-400 text-xs">{k}</p>
              <p className={`text-xl font-semibold ${up == null ? "" : up ? "text-green-400" : "text-red-400"}`}>{v}</p>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-lg p-4">
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-semibold">{sel ? `${sel.name} (${sel.symbol})` : data.index.name}</h3>
              {sel && <button onClick={() => setSelected(null)} className="text-xs text-slate-400 hover:text-white">Show index</button>}
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={chartData}>
                <XAxis dataKey="date" tick={{ fill: "#8f939a", fontSize: 11 }} minTickGap={50} />
                <YAxis tick={{ fill: "#8f939a", fontSize: 11 }} domain={["auto", "auto"]} width={60} />
                <Tooltip contentStyle={{ background: "#16171a", border: "1px solid #2e3035" }} />
                {revealed.map((e) => <ReferenceLine key={e.i} x={data.dates[e.day]} stroke="#cfae5e" strokeDasharray="3 3" />)}
                <Line dataKey="price" name={sel ? sel.symbol : data.index.name} stroke={sel ? "#6f9bc9" : "#4fb37f"} dot={false} strokeWidth={2} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
            <p className="text-[11px] text-slate-500 mt-1">Dashed lines mark news events. Click a stock below to chart it.</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
            <h3 className="font-semibold mb-2">News so far</h3>
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {revealed.length === 0 && <p className="text-sm text-slate-500">No major headlines yet. Keep an eye on prices.</p>}
              {[...revealed].reverse().map((e) => (
                <button key={e.i} onClick={() => setNews(e)} className="block text-left w-full">
                  <p className="text-xs text-slate-500">{fmtDate(data.dates[e.day])}</p>
                  <p className="text-sm font-medium hover:text-green-400">{e.headline}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-slate-400 border-b border-slate-800">
              <tr>{["Stock", "Price", "Day", "Since start", "You own", "P/L", "Trade"].map((h) => <th key={h} className="p-3 text-left font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {stocks.map((s) => {
                const p = priceAt(s, day);
                const prev = day > 0 ? priceAt(s, day - 1) : null;
                const first = s.closes.find((c) => c != null);
                const h = game.holdings[s.symbol];
                const dchg = p && prev ? (p / prev - 1) * 100 : 0;
                const since = p && first ? (p / first - 1) * 100 : 0;
                const pl = h && p ? (p - h.avg) * h.qty : null;
                return (
                  <tr key={s.symbol} className={`border-t border-slate-800 ${selected === s.symbol ? "bg-slate-800/60" : ""}`}>
                    <td className="p-3 cursor-pointer" onClick={() => setSelected(s.symbol)}>
                      <p className="font-medium hover:text-green-400">{s.name}</p><p className="text-xs text-slate-500">{s.symbol}</p>
                    </td>
                    <td className="p-3">{p ? `${cur}${p.toFixed(2)}` : <span className="text-slate-500">not listed yet</span>}</td>
                    <td className={`p-3 ${dchg >= 0 ? "text-green-400" : "text-red-400"}`}>{p && prev ? fmtPct(dchg) : "—"}</td>
                    <td className={`p-3 ${since >= 0 ? "text-green-400" : "text-red-400"}`}>{p ? fmtPct(since) : "—"}</td>
                    <td className="p-3">{h ? `${h.qty} @ ${h.avg.toFixed(2)}` : "—"}</td>
                    <td className={`p-3 ${pl == null ? "text-slate-500" : pl >= 0 ? "text-green-400" : "text-red-400"}`}>{pl == null ? "—" : fmtMoney(pl, cur)}</td>
                    <td className="p-3">
                      <div className="flex gap-1 items-center">
                        <input type="number" min="1" value={qty[s.symbol] ?? ""} onChange={(e) => setQty({ ...qty, [s.symbol]: e.target.value })}
                          placeholder="Qty" className="w-20 bg-slate-800 border border-slate-700 rounded px-2 py-1" />
                        <button onClick={() => p && setQty({ ...qty, [s.symbol]: String(Math.floor(game.cash / p)) })} className="text-xs text-slate-400 px-1 hover:text-white">Max</button>
                        <button onClick={() => trade(s, "BUY")} className="px-2 py-1 rounded bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white text-xs font-semibold">Buy</button>
                        <button onClick={() => trade(s, "SELL")} disabled={!h} className="px-2 py-1 rounded bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white text-xs font-semibold disabled:opacity-30">Sell</button>
                        {h && <button onClick={() => trade(s, "SELL", h.qty)} className="text-xs text-slate-400 px-1 hover:text-white">All</button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500 mt-3">Trades fill at the day's closing price. Prices are shown as they traded at the time (adjusted for later stock splits). Dividends are not included.</p>
      </div>

      {news && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setNews(null)}>
          <div className="bg-slate-900 border border-slate-700 rounded-lg p-6 max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
            <p className="text-xs font-semibold text-yellow-400 tracking-wide mb-1">NEWS · {fmtDate(data.dates[news.day])}</p>
            <h2 className="text-xl font-semibold mb-3">{news.headline}</h2>
            <p className="text-slate-300 mb-5">{news.detail}</p>
            <p className="text-xs text-slate-500 mb-4">{data.index.name} today: {fmtPct(day > 0 ? (idx[news.day] / idx[Math.max(news.day - 1, 0)] - 1) * 100 : 0)}</p>
            <button onClick={() => setNews(null)} className="bg-green-500 hover:bg-green-600 px-5 py-2 rounded-lg font-medium">Back to trading</button>
          </div>
        </div>
      )}
    </div>
  );
}
