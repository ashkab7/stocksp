import { useState } from "react";
import API from "../services/api";

/** Text box with Yahoo search suggestions. Calls onPick(symbol). */
export default function SymbolPicker({ onPick, placeholder = "Search a stock (e.g. AAPL, RELIANCE.NS)", buttonLabel = "Select" }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);

  const search = async () => {
    if (!q.trim()) return;
    setBusy(true);
    try {
      const r = await API.get(`/stock/search/${encodeURIComponent(q.trim())}`);
      setResults((r.data || []).filter((x) => x.symbol).slice(0, 8));
    } catch {
      setResults([]);
    } finally {
      setBusy(false);
    }
  };

  const pick = (sym) => {
    setResults([]);
    setQ("");
    onPick(sym.toUpperCase());
  };

  return (
    <div className="relative">
      <div className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()}
          placeholder={placeholder} className="flex-1 bg-slate-700 rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-green-400" />
        <button onClick={search} className="px-4 rounded-xl bg-slate-600 hover:bg-slate-500 font-semibold">{busy ? "..." : "Search"}</button>
        {q.trim() && <button onClick={() => pick(q.trim())} className="px-4 rounded-xl bg-green-500 hover:bg-green-600 font-semibold">{buttonLabel}</button>}
      </div>
      {results.length > 0 && (
        <div className="absolute z-30 mt-1 w-full bg-slate-900 border border-slate-700 rounded-xl overflow-hidden">
          {results.map((r) => (
            <button key={r.symbol} onClick={() => pick(r.symbol)} className="w-full text-left px-4 py-2 hover:bg-slate-800 flex justify-between">
              <span className="font-bold">{r.symbol}</span><span className="text-slate-400 text-sm truncate ml-4">{r.description}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
