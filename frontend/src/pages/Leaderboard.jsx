import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import API from "../services/api";
import { fmtMoney, fmtPct } from "../utils/portfolio";

export default function Leaderboard() {
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get("/leaderboard").then((r) => setRows(r.data || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const shown = rows.filter((r) => filter === "all" || r.type === filter);
  const medal = (i) => `${i + 1}`;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />
      <div className="max-w-5xl mx-auto px-6 py-8">
        <h1 className="text-3xl font-semibold text-slate-100 mb-1">Leaderboard</h1>
        <p className="text-slate-400 mb-6">Ranked by total return on starting money (cash + live value of holdings). AI bots compete too.</p>

        <div className="flex gap-2 mb-4">
          {[["all", "Everyone"], ["user", "Traders"], ["bot", "AI bots"]].map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} className={`px-4 py-2 rounded-xl font-semibold ${filter === k ? "bg-green-500 text-slate-900" : "bg-slate-800 text-slate-300"}`}>{l}</button>
          ))}
        </div>

        <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
          {loading ? <p className="p-6 text-slate-400">Loading live values...</p> : (
            <table className="w-full">
              <thead className="bg-slate-700/60 text-slate-300 text-sm"><tr>
                {["Rank", "Name", "Return", "Account value", "Positions", "Trades"].map((h) => <th key={h} className="p-3 text-left">{h}</th>)}
              </tr></thead>
              <tbody>
                {shown.map((r, i) => (
                  <tr key={`${r.type}-${r.name}-${i}`} className={`border-t border-slate-700 ${r.is_me && r.type === "user" ? "bg-green-500/10" : ""}`}>
                    <td className="p-3 text-slate-400">{medal(i)}</td>
                    <td className="p-3 font-semibold">
                      {r.type === "bot" ? <span className="text-xs text-slate-400 mr-1">BOT</span> : ""}{r.name}{r.is_me && r.type === "user" ? <span className="ml-2 text-xs text-green-400">(you)</span> : ""}
                      {r.strategy && <span className="ml-2 text-xs text-slate-400">{r.strategy.replace("_", " ")}</span>}
                    </td>
                    <td className={`p-3 font-bold ${r.return_pct >= 0 ? "text-green-400" : "text-red-400"}`}>{fmtPct(r.return_pct)}</td>
                    <td className="p-3">{fmtMoney(r.equity)}</td>
                    <td className="p-3">{r.positions}</td>
                    <td className="p-3 text-slate-400">{r.trades ?? "—"}</td>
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
