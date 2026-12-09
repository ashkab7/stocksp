import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import OrderTicket from "../components/OrderTicket";
import ChartModal from "../components/ChartModal";
import SymbolPicker from "../components/SymbolPicker";
import API, { errMsg } from "../services/api";
import { currencyForSymbol, fmtPct } from "../utils/portfolio";

export default function Watchlists() {
  const [lists, setLists] = useState([]);
  const [activeKey, setActiveKey] = useState("default");
  const [newName, setNewName] = useState("");
  const [ticket, setTicket] = useState(null);
  const [chart, setChart] = useState(null);
  const [loading, setLoading] = useState(true);

  const keyOf = (l) => (l.id == null ? "default" : String(l.id));

  const load = async () => {
    try {
      const r = await API.get("/watchlist/lists?prices=1");
      setLists(r.data || []);
    } catch (e) {
      toast.error(errMsg(e, "Failed to load watchlists"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const active = lists.find((l) => keyOf(l) === activeKey) || lists[0];

  const createList = async () => {
    if (!newName.trim()) return;
    try {
      const r = await API.post("/watchlist/lists", { name: newName.trim() });
      setNewName("");
      await load();
      setActiveKey(String(r.data.id));
    } catch (e) {
      toast.error(errMsg(e, "Could not create list"));
    }
  };

  const renameList = async () => {
    const name = window.prompt("New name for this watchlist", active.name);
    if (!name) return;
    try {
      await API.put(`/watchlist/lists/${active.id}`, { name });
      load();
    } catch (e) {
      toast.error(errMsg(e, "Could not rename"));
    }
  };

  const deleteList = async () => {
    if (!window.confirm(`Delete the watchlist "${active.name}"?`)) return;
    try {
      await API.delete(`/watchlist/lists/${active.id}`);
      setActiveKey("default");
      load();
    } catch (e) {
      toast.error(errMsg(e, "Could not delete"));
    }
  };

  const addSymbol = async (symbol) => {
    try {
      await API.post("/watchlist/add", { symbol, list_id: active?.id ?? null });
      toast.success(`${symbol} added to ${active.name}`);
      load();
    } catch (e) {
      toast.error(errMsg(e, "Could not add"));
    }
  };

  const removeSymbol = async (symbol) => {
    try {
      await API.post("/watchlist/remove", { symbol, list_id: active?.id ?? null });
      load();
    } catch (e) {
      toast.error(errMsg(e, "Could not remove"));
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />
      <div className="max-w-7xl mx-auto px-6 py-8">
        <h1 className="text-3xl font-semibold text-slate-100 mb-1">Watchlists</h1>
        <p className="text-slate-400 mb-6">Group the stocks you're tracking into as many lists as you like. The ☆ star on Dashboard and Market adds to "My Watchlist".</p>

        <div className="flex flex-wrap gap-2 mb-6 items-center">
          {lists.map((l) => (
            <button key={keyOf(l)} onClick={() => setActiveKey(keyOf(l))}
              className={`px-4 py-2 rounded-xl font-semibold ${keyOf(l) === keyOf(active || {}) ? "bg-green-500 text-slate-900" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}>
              {l.name} <span className="opacity-60 text-xs">({l.symbols.length})</span>
            </button>
          ))}
          <div className="flex gap-2 ml-auto">
            <input value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && createList()}
              placeholder="New list name" className="bg-slate-800 rounded-xl px-3 py-2 outline-none border border-slate-700" />
            <button onClick={createList} className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 font-semibold">+ New list</button>
          </div>
        </div>

        {active && (
          <div className="bg-slate-800 rounded-lg border border-slate-700 p-5">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">{active.name}</h2>
              {!active.is_default && (
                <div className="flex gap-2">
                  <button onClick={renameList} className="px-3 py-1 rounded-lg bg-slate-700 text-sm">Rename</button>
                  <button onClick={deleteList} className="px-3 py-1 rounded-lg bg-red-500/20 text-red-400 text-sm">Delete list</button>
                </div>
              )}
            </div>
            <div className="mb-5"><SymbolPicker buttonLabel="Add" placeholder="Add a stock to this list" onPick={addSymbol} /></div>

            {loading ? <p className="text-slate-400">Loading...</p> : (active.quotes || []).length === 0 ? (
              <p className="text-slate-400">This list is empty. Search above to add stocks.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-slate-400"><tr>
                  <th className="p-2 text-left">Symbol</th><th className="p-2 text-left">Price</th><th className="p-2 text-left">Day change</th>
                  <th className="p-2 text-left">Open</th><th className="p-2 text-left">High</th><th className="p-2 text-left">Low</th><th className="p-2 text-left">Prev close</th><th></th>
                </tr></thead>
                <tbody>
                  {active.quotes.map((q) => (
                    <tr key={q.symbol} className="border-t border-slate-700">
                      <td className="p-2 font-bold"><button onClick={() => setChart(q.symbol)} className="hover:text-green-400">{q.symbol}</button></td>
                      <td className="p-2">{q.c ? `${currencyForSymbol(q.symbol)}${Number(q.c).toFixed(2)}` : "—"}</td>
                      <td className={`p-2 ${(q.dp || 0) >= 0 ? "text-green-400" : "text-red-400"}`}>{q.dp != null ? fmtPct(q.dp) : "—"}</td>
                      {["o", "h", "l", "pc"].map((k) => <td key={k} className="p-2 text-slate-300">{q[k] != null ? Number(q[k]).toFixed(2) : "—"}</td>)}
                      <td className="p-2">
                        <div className="flex gap-1 justify-end">
                          <button onClick={() => setChart(q.symbol)} className="px-2 py-1 rounded bg-slate-700 text-xs">Chart</button>
                          <button onClick={() => setTicket({ symbol: q.symbol, side: "BUY", price: q.c })} className="px-2 py-1 rounded bg-green-500/20 text-green-400 text-xs font-bold">Buy</button>
                          <button onClick={() => setTicket({ symbol: q.symbol, side: "SELL", price: q.c })} className="px-2 py-1 rounded bg-red-500/20 text-red-400 text-xs font-bold">Sell</button>
                          <button onClick={() => removeSymbol(q.symbol)} className="px-2 py-1 rounded bg-slate-900 text-xs">✕</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
      {ticket && <OrderTicket {...ticket} onClose={() => setTicket(null)} />}
      {chart && <ChartModal symbol={chart} onClose={() => setChart(null)} />}
    </div>
  );
}
