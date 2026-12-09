import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import API from "../services/api";
import { fmtPct } from "../utils/portfolio";

const DIFF_STYLE = {
  Easy: "text-green-400 border-green-500/40",
  Medium: "text-yellow-400 border-yellow-500/40",
  Hard: "text-red-400 border-red-500/40",
  Expert: "text-purple-400 border-purple-500/40",
};

export default function TimeMachine() {
  const [scenarios, setScenarios] = useState([]);
  const [best, setBest] = useState({});
  const [region, setRegion] = useState(localStorage.getItem("marketRegion") === "India" ? "India" : "US");

  useEffect(() => {
    API.get("/history-sim/scenarios").then((r) => setScenarios(r.data || [])).catch(() => {});
    API.get("/history-sim/results").then((r) => setBest(r.data?.best || {})).catch(() => {});
  }, []);

  const shown = scenarios.filter((s) => s.region === region);
  const inProgress = (id) => {
    try { const s = JSON.parse(localStorage.getItem(`tm:${id}`)); return s && !s.finished; } catch { return false; }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />
      <div className="max-w-6xl mx-auto px-6 py-8">
        <h1 className="text-3xl font-semibold text-slate-100 mb-1">Time Machine</h1>
        <p className="text-slate-400 mb-6 max-w-3xl">
          Go back to the biggest moments in market history and trade through them day by day with real prices.
          You only see the news as it happens, with no hindsight. Can you beat simply holding the index?
        </p>

        <div className="flex gap-2 mb-6">
          {[["US", "US / Global"], ["India", "India"]].map(([k, l]) => (
            <button key={k} onClick={() => setRegion(k)}
              className={`px-4 py-2 rounded-lg font-medium ${region === k ? "bg-slate-700 text-white" : "bg-slate-900 text-slate-400 hover:text-white"}`}>
              {l} <span className="text-xs opacity-60">({scenarios.filter((s) => s.region === k).length})</span>
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {shown.map((s) => {
            const b = best[s.id];
            return (
              <Link key={s.id} to={`/time-machine/${s.id}`}
                className="block bg-slate-900 border border-slate-800 hover:border-slate-600 rounded-lg p-5 transition">
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <p className="text-xs text-slate-500 font-mono">{s.year} · {s.index_name}</p>
                    <h2 className="text-xl font-semibold mt-0.5">{s.title}</h2>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded border ${DIFF_STYLE[s.difficulty] || "text-slate-400 border-slate-600"}`}>{s.difficulty}</span>
                </div>
                <p className="text-slate-400 text-sm mt-2">{s.tagline}</p>
                <div className="flex justify-between items-center mt-4 text-xs">
                  <span className="text-slate-500">{s.start} → {s.end} · {s.stock_count} stocks</span>
                  {b ? (
                    <span className={b.beat_index ? "text-green-400" : "text-slate-400"}>
                      Best: {fmtPct(b.return_pct)} {b.beat_index ? "· beat the index" : `· index ${fmtPct(b.index_return_pct)}`}
                    </span>
                  ) : inProgress(s.id) ? <span className="text-yellow-400">In progress</span> : <span className="text-slate-500">Not played</span>}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
