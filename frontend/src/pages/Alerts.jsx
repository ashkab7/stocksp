import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import SymbolPicker from "../components/SymbolPicker";
import API, { errMsg } from "../services/api";
import { currencyForSymbol } from "../utils/portfolio";

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [symbol, setSymbol] = useState("");
  const [price, setPrice] = useState(null);
  const [condition, setCondition] = useState("ABOVE");
  const [target, setTarget] = useState("");
  const [note, setNote] = useState("");

  const load = () => API.get("/alerts").then((r) => setAlerts(r.data || [])).catch(() => {});
  useEffect(() => { load(); }, []);

  const pick = async (sym) => {
    setSymbol(sym);
    setPrice(null);
    try {
      const r = await API.get(`/stock/${sym}`);
      if (r.data?.c) {
        setPrice(r.data.c);
        setTarget((r.data.c * 1.05).toFixed(2));
      }
    } catch { /* ignore */ }
  };

  const create = async () => {
    try {
      await API.post("/alerts", { stock_symbol: symbol, condition, target_price: target, note });
      toast.success("Alert created. You'll get a pop-up when it triggers.");
      setNote("");
      load();
    } catch (e) {
      toast.error(errMsg(e, "Could not create alert"));
    }
  };

  const remove = async (id) => {
    await API.delete(`/alerts/${id}`).catch(() => {});
    load();
  };

  const cur = currencyForSymbol(symbol);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />
      <div className="max-w-5xl mx-auto px-6 py-8">
        <h1 className="text-3xl font-semibold text-slate-100 mb-1">Price Alerts</h1>
        <p className="text-slate-400 mb-6">Get notified when a stock crosses a price. Alerts are checked every minute while the backend runs.</p>

        <div className="bg-slate-800 rounded-lg p-5 border border-slate-700 mb-6">
          <SymbolPicker onPick={pick} />
          {symbol && (
            <div className="mt-4 grid md:grid-cols-5 gap-3 items-end">
              <div>
                <p className="text-sm text-slate-400">Stock</p>
                <p className="text-xl font-bold">{symbol}</p>
                <p className="text-xs text-slate-400">{price ? `Now ${cur}${price.toFixed(2)}` : "loading price..."}</p>
              </div>
              <div>
                <label className="text-sm text-slate-400">When price goes</label>
                <select value={condition} onChange={(e) => setCondition(e.target.value)} className="w-full bg-slate-700 rounded-xl px-3 py-2">
                  <option value="ABOVE">Above</option>
                  <option value="BELOW">Below</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-slate-400">Price</label>
                <input type="number" step="0.01" value={target} onChange={(e) => setTarget(e.target.value)} className="w-full bg-slate-700 rounded-xl px-3 py-2" />
              </div>
              <div>
                <label className="text-sm text-slate-400">Note (optional)</label>
                <input value={note} onChange={(e) => setNote(e.target.value)} className="w-full bg-slate-700 rounded-xl px-3 py-2" />
              </div>
              <button onClick={create} className="bg-green-500 hover:bg-green-600 rounded-xl py-2 font-bold">Create alert</button>
            </div>
          )}
        </div>

        <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
          {alerts.length === 0 ? <p className="p-6 text-slate-400">No alerts yet.</p> : (
            <table className="w-full text-sm">
              <thead className="bg-slate-700/60 text-slate-300"><tr>
                {["Symbol", "Condition", "Status", "Note", "Created", ""].map((h) => <th key={h} className="p-3 text-left">{h}</th>)}
              </tr></thead>
              <tbody>
                {alerts.map((a) => (
                  <tr key={a.id} className="border-t border-slate-700">
                    <td className="p-3 font-bold">{a.symbol}</td>
                    <td className="p-3">{a.condition === "ABOVE" ? "≥" : "≤"} {currencyForSymbol(a.symbol)}{Number(a.target_price).toFixed(2)}</td>
                    <td className="p-3">{a.triggered
                      ? <span className="text-green-400">Triggered at {Number(a.triggered_price).toFixed(2)} · {a.triggered_at}</span>
                      : <span className="text-yellow-400">Watching</span>}</td>
                    <td className="p-3 text-slate-400">{a.note}</td>
                    <td className="p-3 text-slate-400">{a.created_at}</td>
                    <td className="p-3"><button onClick={() => remove(a.id)} className="text-red-400 text-xs font-bold">Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
