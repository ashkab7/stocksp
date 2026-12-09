import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import API, { errMsg } from "../services/api";
import { currencyForSymbol } from "../utils/portfolio";

/**
 * Full order ticket: market / limit / stop / trailing-stop orders,
 * with optional stop-loss + take-profit (bracket) on market buys.
 */
export default function OrderTicket({ symbol, side: initialSide = "BUY", price: initialPrice, maxQty, onClose, onDone }) {
  const [side, setSide] = useState(initialSide.toUpperCase());
  const [orderType, setOrderType] = useState("MARKET");
  const [quantity, setQuantity] = useState("1");
  const [target, setTarget] = useState("");
  const [trailPct, setTrailPct] = useState("5");
  const [stopLoss, setStopLoss] = useState("");
  const [takeProfit, setTakeProfit] = useState("");
  const [price, setPrice] = useState(initialPrice || null);
  const [quote, setQuote] = useState(null);
  const [limitPrice, setLimitPrice] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [cash, setCash] = useState(null);
  const [owned, setOwned] = useState(maxQty ?? null);
  const [busy, setBusy] = useState(false);
  const cur = currencyForSymbol(symbol);

  useEffect(() => {
    API.get(`/stock/${symbol}`).then((r) => { if (r.data?.c) { setPrice(r.data.c); setQuote(r.data); } }).catch(() => {});
    API.get("/stock/portfolio").then((r) => {
      setCash(r.data.wallet_balance);
      const h = (r.data.holdings || []).find((x) => x.symbol === symbol);
      setOwned(h ? h.quantity : 0);
    }).catch(() => {});
  }, [symbol]);

  const qty = parseInt(quantity) || 0;
  const execPrice = orderType === "MARKET" || orderType === "TRAILING" ? price
    : orderType === "STOP_LIMIT" ? parseFloat(limitPrice) || parseFloat(target) || price
    : parseFloat(target) || price;
  const estimate = qty * (execPrice || 0);
  const isBuy = side === "BUY";

  const pickPreset = (pct, setter) => price && setter((price * (1 + pct / 100)).toFixed(2));

  const submit = async () => {
    if (qty < 1) return toast.error("Enter a quantity of at least 1");
    setBusy(true);
    try {
      if (orderType === "MARKET") {
        const body = { stock_symbol: symbol, quantity: qty };
        if (isBuy) {
          if (stopLoss) body.stop_loss = parseFloat(stopLoss);
          if (takeProfit) body.take_profit = parseFloat(takeProfit);
        }
        const r = await API.post(`/trade/${isBuy ? "buy" : "sell"}`, body);
        toast.success(`✅ ${isBuy ? "Bought" : "Sold"} ${qty} ${symbol} @ ${cur}${Number(r.data.price || price).toFixed(2)}${body.stop_loss || body.take_profit ? " (exits attached)" : ""}`, { duration: 6000 });
      } else {
        const body = { stock_symbol: symbol, side, order_type: orderType, quantity: qty };
        if (orderType === "TRAILING") body.trail_pct = parseFloat(trailPct);
        else body.target_price = parseFloat(target);
        if (orderType === "STOP_LIMIT") body.limit_price = parseFloat(limitPrice);
        const r = await API.post("/orders", body);
        toast.success(r.data.note || `✅ ${orderType.replace("_", "-").toLowerCase()} ${side.toLowerCase()} order placed (pending)`, { duration: 6000 });
      }
      onDone && onDone();
      onClose();
    } catch (e) {
      toast.error(errMsg(e, "Order failed"));
    } finally {
      setBusy(false);
      setReviewing(false);
    }
  };

  const review = () => {
    if (qty < 1) return toast.error("Enter a quantity of at least 1");
    if ((orderType === "LIMIT" || orderType === "STOP" || orderType === "STOP_LIMIT") && !(parseFloat(target) > 0))
      return toast.error("Enter a trigger price");
    if (orderType === "STOP_LIMIT" && !(parseFloat(limitPrice) > 0)) return toast.error("Enter a limit price");
    setReviewing(true);
  };

  const summary = () => {
    if (orderType === "MARKET") return `${side} ${qty} ${symbol} at market (~${cur}${(price || 0).toFixed(2)})`;
    if (orderType === "TRAILING") return `SELL ${qty} ${symbol} if it falls ${trailPct}% from its highest price`;
    if (orderType === "STOP_LIMIT") return `When ${symbol} ${isBuy ? "rises to" : "falls to"} ${cur}${target}, place a limit ${side} of ${qty} at ${cur}${limitPrice}`;
    if (orderType === "STOP") return `${side} ${qty} ${symbol} when price ${isBuy ? "rises to" : "falls to"} ${cur}${target}`;
    return `${side} ${qty} ${symbol} when price ${isBuy ? "drops to" : "rises to"} ${cur}${target}`;
  };

  const types = isBuy ? ["MARKET", "LIMIT", "STOP", "STOP_LIMIT"] : ["MARKET", "LIMIT", "STOP", "STOP_LIMIT", "TRAILING"];
  const typeHelp = {
    MARKET: "Executes now at the current price.",
    LIMIT: isBuy ? "Buys only if the price drops to your limit or lower." : "Sells only if the price rises to your limit or higher (take-profit).",
    STOP: isBuy ? "Buys once the price rises to your stop (breakout entry)." : "Sells if the price falls to your stop (stop-loss).",
    STOP_LIMIT: isBuy ? "When the price rises to the stop, a limit buy is placed (won't pay above your limit)." : "When the price falls to the stop, a limit sell is placed (won't sell below your limit).",
    TRAILING: "A stop-loss that follows the price up, staying a fixed % below the highest price.",
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-slate-800 p-6 rounded-xl w-full max-w-md border border-slate-700" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-2xl font-bold">{symbol}</h2>
            <p className="text-slate-400">LTP {price ? `${cur}${price.toFixed(2)}` : "loading..."}
              {quote?.dp != null && <span className={`ml-2 ${quote.dp >= 0 ? "text-green-400" : "text-red-400"}`}>{quote.dp >= 0 ? "+" : ""}{quote.dp.toFixed(2)}%</span>}
            </p>
            {quote && (
              <p className="text-[11px] text-slate-500 font-mono mt-1">
                O {quote.o?.toFixed(2) ?? "—"} · H {quote.h?.toFixed(2) ?? "—"} · L {quote.l?.toFixed(2) ?? "—"} · Prev C {quote.pc?.toFixed(2) ?? "—"}
              </p>
            )}
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl">✕</button>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-4 bg-slate-900 p-1 rounded-xl">
          {["BUY", "SELL"].map((s) => (
            <button key={s} onClick={() => { setSide(s); if (s === "BUY" && orderType === "TRAILING") setOrderType("MARKET"); }}
              className={`py-2 rounded-lg font-bold ${side === s ? (s === "BUY" ? "bg-green-500" : "bg-red-500") : "text-slate-400"}`}>
              {s}
            </button>
          ))}
        </div>

        <div className="flex gap-2 mb-2 flex-wrap">
          {types.map((t) => (
            <button key={t} onClick={() => setOrderType(t)}
              className={`px-3 py-1 rounded-lg text-sm font-semibold border ${orderType === t ? "border-green-400 text-green-400" : "border-slate-600 text-slate-400"}`}>
              {t === "TRAILING" ? "TRAIL STOP" : t === "STOP_LIMIT" ? "STOP-LIMIT" : t}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-400 mb-4">{typeHelp[orderType]}</p>

        <label className="block text-slate-300 text-sm mb-1">Quantity {!isBuy && owned != null && <span className="text-slate-500">(you own {owned})</span>}</label>
        <div className="flex gap-2 mb-4">
          <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)}
            className="flex-1 bg-slate-700 rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-green-400" />
          {!isBuy && owned > 0 && (
            <button onClick={() => setQuantity(String(owned))} className="px-3 rounded-xl bg-slate-700 text-sm">All</button>
          )}
          {isBuy && cash != null && price > 0 && (
            <button onClick={() => setQuantity(String(Math.floor(cash / price)))} className="px-3 rounded-xl bg-slate-700 text-sm">Max</button>
          )}
        </div>

        {(orderType === "LIMIT" || orderType === "STOP" || orderType === "STOP_LIMIT") && (
          <div className={orderType === "STOP_LIMIT" ? "grid grid-cols-2 gap-2" : ""}>
            <div>
              <label className="block text-slate-300 text-sm mb-1">{orderType === "LIMIT" ? "Limit" : "Stop (trigger)"} price</label>
              <input type="number" step="0.01" value={target} onChange={(e) => setTarget(e.target.value)} placeholder={price ? price.toFixed(2) : ""}
                className="w-full bg-slate-700 rounded-xl px-4 py-2 mb-4 outline-none focus:ring-2 focus:ring-green-400" />
            </div>
            {orderType === "STOP_LIMIT" && (
              <div>
                <label className="block text-slate-300 text-sm mb-1">Limit price</label>
                <input type="number" step="0.01" value={limitPrice} onChange={(e) => setLimitPrice(e.target.value)} placeholder={target || ""}
                  className="w-full bg-slate-700 rounded-xl px-4 py-2 mb-4 outline-none focus:ring-2 focus:ring-green-400" />
              </div>
            )}
          </div>
        )}

        {orderType === "TRAILING" && (
          <>
            <label className="block text-slate-300 text-sm mb-1">Trail %</label>
            <input type="number" step="0.5" value={trailPct} onChange={(e) => setTrailPct(e.target.value)}
              className="w-full bg-slate-700 rounded-xl px-4 py-2 mb-1 outline-none focus:ring-2 focus:ring-green-400" />
            {price && <p className="text-xs text-slate-400 mb-4">Starts at {cur}{(price * (1 - (parseFloat(trailPct) || 0) / 100)).toFixed(2)} and moves up with the price.</p>}
          </>
        )}

        {orderType === "MARKET" && isBuy && (
          <div className="bg-slate-900 rounded-xl p-3 mb-4">
            <p className="text-sm font-semibold mb-2">Protect this trade (optional)</p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-red-400">Stop-loss</label>
                <input type="number" step="0.01" value={stopLoss} onChange={(e) => setStopLoss(e.target.value)}
                  className="w-full bg-slate-700 rounded-lg px-3 py-1.5 outline-none" />
                <div className="flex gap-1 mt-1">
                  {[-3, -5, -10].map((p) => <button key={p} onClick={() => pickPreset(p, setStopLoss)} className="text-[10px] px-1.5 rounded bg-slate-700">{p}%</button>)}
                </div>
              </div>
              <div>
                <label className="text-xs text-green-400">Take-profit</label>
                <input type="number" step="0.01" value={takeProfit} onChange={(e) => setTakeProfit(e.target.value)}
                  className="w-full bg-slate-700 rounded-lg px-3 py-1.5 outline-none" />
                <div className="flex gap-1 mt-1">
                  {[5, 10, 20].map((p) => <button key={p} onClick={() => pickPreset(p, setTakeProfit)} className="text-[10px] px-1.5 rounded bg-slate-700">+{p}%</button>)}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 mt-2">Whichever hits first sells the position and cancels the other.</p>
          </div>
        )}

        <div className="flex justify-between text-sm text-slate-300 mb-1">
          <span>Estimated {isBuy ? "cost" : "proceeds"}</span>
          <span className="font-bold">{cur}{estimate.toFixed(2)}</span>
        </div>
        {cash != null && (
          <div className="flex justify-between text-sm text-slate-400 mb-4">
            <span>Available cash</span><span>{cash.toFixed(2)}</span>
          </div>
        )}
        {isBuy && cash != null && orderType === "MARKET" && estimate > cash && (
          <p className="text-red-400 text-sm mb-3">Not enough cash for this order.</p>
        )}

        {!reviewing ? (
          <button onClick={review}
            className={`w-full py-3 rounded-xl font-bold text-lg ${isBuy ? "bg-green-500 hover:bg-green-600" : "bg-red-500 hover:bg-red-600"}`}>
            Review {side.toLowerCase()} order
          </button>
        ) : (
          <div className="bg-slate-900 rounded-xl p-4 border border-slate-600">
            <p className="text-sm text-slate-400 mb-1">Confirm your order</p>
            <p className="font-semibold mb-1">{summary()}</p>
            {orderType === "MARKET" && isBuy && (stopLoss || takeProfit) && (
              <p className="text-xs text-slate-400 mb-1">Exits: {stopLoss && `stop-loss ${cur}${stopLoss}`} {takeProfit && `· take-profit ${cur}${takeProfit}`}</p>
            )}
            <p className="text-xs text-slate-400 mb-3">Estimated {isBuy ? "cost" : "proceeds"}: {cur}{estimate.toFixed(2)}</p>
            <div className="flex gap-2">
              <button onClick={submit} disabled={busy}
                className={`flex-1 py-2.5 rounded-xl font-bold disabled:opacity-50 ${isBuy ? "bg-green-500 hover:bg-green-600" : "bg-red-500 hover:bg-red-600"}`}>
                {busy ? "Placing..." : `Confirm ${side}`}
              </button>
              <button onClick={() => setReviewing(false)} className="flex-1 py-2.5 rounded-xl font-bold bg-slate-600">Edit</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
