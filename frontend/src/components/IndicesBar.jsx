import { useEffect, useState } from "react";
import API from "../services/api";
import ChartModal from "./ChartModal";

/** Live strip of major indices: NIFTY 50, SENSEX, NIFTY BANK, S&P 500, NASDAQ, DOW. Click for chart. */
export default function IndicesBar() {
  const [indices, setIndices] = useState([]);
  const [chart, setChart] = useState(null);

  useEffect(() => {
    const load = () => API.get("/stock/indices").then((r) => setIndices(r.data || [])).catch(() => {});
    load();
    const id = setInterval(load, 60000);
    return () => clearInterval(id);
  }, []);

  if (indices.length === 0) return null;

  return (
    <>
      <div className="flex gap-3 overflow-x-auto no-scrollbar mb-6">
        {indices.map((i) => {
          const up = (i.dp || 0) >= 0;
          return (
            <button key={i.symbol} onClick={() => setChart(i.symbol)}
              className="min-w-[180px] text-left bg-slate-800/80 hover:bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 transition">
              <div className="flex justify-between text-xs text-slate-400">
                <span className="font-semibold">{i.name}</span><span>{i.region === "India" ? "🇮🇳" : "🇺🇸"}</span>
              </div>
              <div className="text-lg font-bold">{Number(i.c).toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
              <div className={`text-sm font-semibold ${up ? "text-green-400" : "text-red-400"}`}>
                {up ? "▲" : "▼"} {Math.abs(i.d || 0).toFixed(2)} ({up ? "+" : ""}{(i.dp || 0).toFixed(2)}%)
              </div>
              {i.h != null && (
                <div className="text-[10px] text-slate-500 font-mono mt-1">H {i.h?.toFixed(0)} · L {i.l?.toFixed(0)} · O {i.o?.toFixed(0)}</div>
              )}
            </button>
          );
        })}
      </div>
      {chart && <ChartModal symbol={chart} onClose={() => setChart(null)} />}
    </>
  );
}
