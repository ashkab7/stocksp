import { useState } from "react";
import toast from "react-hot-toast";
import API, { errMsg } from "../services/api";
import { currencyForSymbol } from "../utils/portfolio";

/** Attach stop-loss / trailing stop / take-profit to an existing position. */
export default function ExitOrdersModal({ position, onClose, onDone }) {
  const price = Number(position.current_price) || 0;
  const cur = currencyForSymbol(position.symbol);
  const [mode, setMode] = useState("fixed");
  const [stopLoss, setStopLoss] = useState((price * 0.95).toFixed(2));
  const [trailPct, setTrailPct] = useState("5");
  const [takeProfit, setTakeProfit] = useState((price * 1.1).toFixed(2));
  const [qty, setQty] = useState(String(position.quantity));
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      const body = { stock_symbol: position.symbol, quantity: parseInt(qty), take_profit: takeProfit || null };
      if (mode === "fixed") body.stop_loss = stopLoss || null;
      else body.trail_pct = trailPct || null;
      await API.post("/orders/bracket", body);
      toast.success("Exit orders set");
      onDone && onDone();
      onClose();
    } catch (e) {
      toast.error(errMsg(e, "Could not set exits"));
    } finally {
      setBusy(false);
    }
  };

  const slLoss = mode === "fixed" && stopLoss ? (Number(stopLoss) - position.average_price) * (parseInt(qty) || 0) : null;
  const tpGain = takeProfit ? (Number(takeProfit) - position.average_price) * (parseInt(qty) || 0) : null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-slate-800 p-6 rounded-xl w-full max-w-md border border-slate-700" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-2xl font-bold mb-1">Stop-loss & target: {position.symbol}</h2>
        <p className="text-slate-400 text-sm mb-4">LTP {cur}{price.toFixed(2)} · Avg cost {cur}{Number(position.average_price).toFixed(2)}</p>

        <label className="text-sm text-slate-300">Shares to protect</label>
        <input type="number" min="1" max={position.quantity} value={qty} onChange={(e) => setQty(e.target.value)}
          className="w-full bg-slate-700 rounded-xl px-4 py-2 mb-4 outline-none" />

        <div className="flex gap-2 mb-2">
          {[["fixed", "Fixed stop-loss"], ["trail", "Trailing stop"]].map(([k, l]) => (
            <button key={k} onClick={() => setMode(k)} className={`px-3 py-1 rounded-lg text-sm border ${mode === k ? "border-red-400 text-red-400" : "border-slate-600 text-slate-400"}`}>{l}</button>
          ))}
        </div>
        {mode === "fixed" ? (
          <>
            <input type="number" step="0.01" value={stopLoss} onChange={(e) => setStopLoss(e.target.value)} placeholder="Stop-loss price"
              className="w-full bg-slate-700 rounded-xl px-4 py-2 outline-none" />
            {slLoss != null && <p className={`text-xs mt-1 mb-4 ${slLoss < 0 ? "text-red-400" : "text-green-400"}`}>If hit: {slLoss >= 0 ? "+" : ""}{cur}{slLoss.toFixed(2)} vs your cost</p>}
          </>
        ) : (
          <>
            <input type="number" step="0.5" value={trailPct} onChange={(e) => setTrailPct(e.target.value)} placeholder="Trail %"
              className="w-full bg-slate-700 rounded-xl px-4 py-2 outline-none" />
            <p className="text-xs text-slate-400 mt-1 mb-4">Stop starts at {cur}{(price * (1 - (Number(trailPct) || 0) / 100)).toFixed(2)} and rises with new highs.</p>
          </>
        )}

        <label className="text-sm text-slate-300">Take-profit (target) price</label>
        <input type="number" step="0.01" value={takeProfit} onChange={(e) => setTakeProfit(e.target.value)} placeholder="Optional"
          className="w-full bg-slate-700 rounded-xl px-4 py-2 outline-none" />
        {tpGain != null && <p className="text-xs mt-1 text-green-400">If hit: {tpGain >= 0 ? "+" : ""}{cur}{tpGain.toFixed(2)} vs your cost</p>}

        <p className="text-xs text-slate-500 mt-4 mb-4">This replaces any existing exit orders on {position.symbol}. When one side fills, the other is cancelled automatically.</p>
        <div className="flex gap-3">
          <button onClick={save} disabled={busy} className="flex-1 bg-green-500 hover:bg-green-600 py-3 rounded-xl font-bold disabled:opacity-50">{busy ? "Saving..." : "Save exits"}</button>
          <button onClick={onClose} className="flex-1 bg-slate-600 hover:bg-slate-500 py-3 rounded-xl font-bold">Cancel</button>
        </div>
      </div>
    </div>
  );
}
